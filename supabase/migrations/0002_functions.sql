-- Harbour Café (demo): functions
-- The rules that matter run here, inside the database, where the browser can't change them.
-- Who may call each function is set in 0003_security.sql.

-- ----------------------------------------------------------- who is who ----
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()));
$$;

create or replace function public.is_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.staff where user_id = (select auth.uid()) and role = 'manager');
$$;

-- --------------------------------------------------------- opening hours ----
-- True when today's hours (in the café's time zone) include the current time.
-- The manager's pause switch is checked separately, so customers can be told which one applies.
create or replace function public.is_open_now()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select exists (
      select 1
        from public.opening_hours h
       where h.is_open
         and h.weekday = extract(dow from (now() at time zone s.time_zone))::smallint
         and (now() at time zone s.time_zone)::time >= h.opens_at
         and (now() at time zone s.time_zone)::time <  h.closes_at
    )
    from public.cafe_settings s
   where s.id
  ), false);
$$;

-- ------------------------------------------------------------ checkout ----
-- p_items is a JSON array like [{"size_id": "…", "quantity": 2}].
-- No prices come in: every price is read from item_sizes.
-- The whole function is one transaction, so any error undoes everything it did.
create or replace function public.place_order(
  p_name  text,
  p_phone text,
  p_note  text,
  p_items jsonb
)
returns table (order_id uuid, order_number text, total_pesewas integer)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_order  uuid;
  v_number text;
  v_total  integer := 0;
  v_line   record;
  v_size   record;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) not between 1 and 20 then
    raise exception 'INVALID_ITEMS';
  end if;

  -- Every entry must be an object with a size id and a whole-number quantity.
  if exists (
    select 1 from jsonb_array_elements(p_items) e
     where jsonb_typeof(e) <> 'object'
        or coalesce(e ->> 'size_id', '') !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$'
        or coalesce(e ->> 'quantity', '') !~ '^[0-9]{1,3}$'
  ) then
    raise exception 'INVALID_ITEMS';
  end if;

  if not (select accepting_orders from public.cafe_settings where id) then
    raise exception 'ORDERS_PAUSED';
  end if;
  if not public.is_open_now() then
    raise exception 'CAFE_CLOSED';
  end if;

  insert into public.orders (customer_name, customer_phone, note)
  values (trim(p_name), p_phone, nullif(trim(coalesce(p_note, '')), ''))
  returning id, orders.order_number into v_order, v_number;

  -- The same size listed twice is added together. Rows are locked in id order,
  -- so two checkouts that share items always lock them in the same order and never deadlock.
  for v_line in
    select (e ->> 'size_id')::uuid as size_id, sum((e ->> 'quantity')::integer)::integer as quantity
      from jsonb_array_elements(p_items) e
     group by 1
     order by 1
  loop
    if v_line.quantity not between 1 and 20 then
      raise exception 'INVALID_QUANTITY';
    end if;

    select s.id, s.label, s.price_pesewas, s.track_stock, s.stock, m.name as item_name
      into v_size
      from public.item_sizes s
      join public.menu_items m on m.id = s.item_id
      join public.categories c on c.id = m.category_id
     where s.id = v_line.size_id
       and s.is_active and m.is_active and c.is_active
       for update of s;  -- held until the order is saved

    if not found then
      raise exception 'ITEM_UNAVAILABLE';
    end if;

    if v_size.track_stock then
      if v_size.stock < v_line.quantity then
        raise exception 'OUT_OF_STOCK:% (%)', v_size.item_name, v_size.label;
      end if;
      update public.item_sizes set stock = stock - v_line.quantity where id = v_size.id;
      insert into public.stock_changes (size_id, change, reason, order_id)
      values (v_size.id, -v_line.quantity, 'order', v_order);
    end if;

    insert into public.order_items (order_id, size_id, item_name, size_label, unit_price_pesewas, quantity)
    values (v_order, v_size.id, v_size.item_name, v_size.label, v_size.price_pesewas, v_line.quantity);

    v_total := v_total + v_size.price_pesewas * v_line.quantity;
  end loop;

  update public.orders set total_pesewas = v_total where id = v_order;

  return query select v_order, v_number, v_total;
end $$;

-- ------------------------------------------------------- staff: orders ----
-- Orders move forward one step at a time. Any order that isn't finished can be cancelled,
-- and cancelling puts its stock back.
create or replace function public.set_order_status(p_order uuid, p_status public.order_status)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_current public.order_status;
begin
  if not public.is_staff() then
    raise exception 'NOT_STAFF';
  end if;

  select status into v_current from public.orders where id = p_order for update;
  if not found then
    raise exception 'ORDER_NOT_FOUND';
  end if;

  if v_current in ('collected', 'cancelled') then
    raise exception 'ORDER_FINISHED';
  end if;

  if not (
       (v_current = 'received'  and p_status in ('preparing', 'cancelled'))
    or (v_current = 'preparing' and p_status in ('ready', 'cancelled'))
    or (v_current = 'ready'     and p_status in ('collected', 'cancelled'))
  ) then
    raise exception 'INVALID_STATUS_CHANGE';
  end if;

  if p_status = 'cancelled' then
    -- Return stock only for sizes that are still counted.
    with returned as (
      select oi.size_id, sum(oi.quantity)::integer as quantity
        from public.order_items oi
        join public.item_sizes s on s.id = oi.size_id
       where oi.order_id = p_order and s.track_stock
       group by oi.size_id
    ), updated as (
      update public.item_sizes s
         set stock = least(s.stock + r.quantity, 10000)
        from returned r
       where s.id = r.size_id
      returning s.id
    )
    insert into public.stock_changes (size_id, change, reason, order_id, changed_by)
    select r.size_id, r.quantity, 'order_cancelled', p_order, (select auth.uid())
      from returned r
     where r.size_id in (select id from updated);
  end if;

  update public.orders set status = p_status where id = p_order;
end $$;

-- -------------------------------------------------------- staff: stock ----
-- Sets a size's stock to a new number and records the difference and who made it.
create or replace function public.adjust_stock(p_size uuid, p_new_stock integer, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old integer;
begin
  if not public.is_staff() then
    raise exception 'NOT_STAFF';
  end if;
  if p_reason not in ('restock', 'correction') then
    raise exception 'INVALID_REASON';
  end if;
  if p_new_stock is null or p_new_stock not between 0 and 10000 then
    raise exception 'INVALID_STOCK';
  end if;

  select stock into v_old from public.item_sizes where id = p_size for update;
  if not found then
    raise exception 'SIZE_NOT_FOUND';
  end if;

  if p_new_stock <> v_old then
    update public.item_sizes set stock = p_new_stock where id = p_size;
    insert into public.stock_changes (size_id, change, reason, changed_by)
    values (p_size, p_new_stock - v_old, p_reason, (select auth.uid()));
  end if;
end $$;
