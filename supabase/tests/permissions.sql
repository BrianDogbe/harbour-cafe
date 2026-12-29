-- Harbour Café (demo): permission and checkout tests
--
-- How to run: Supabase dashboard -> SQL Editor -> New query -> paste this file -> Run.
-- It creates throwaway users, menu items and orders, acts as each kind of user,
-- and tries to break the rules. At the end it undoes everything, so nothing is saved.
--
-- The result always shows as an error, because raising one is how the script undoes its changes:
--   "PASS: all NN checks passed (test data removed)"  -> every rule held
--   "FAIL: <what went wrong>"                         -> a rule is broken
--
-- Roles: anon = a visitor, authenticated = anyone signed in, service_role = the server.

do $test$
declare
  v_customer uuid := gen_random_uuid();
  v_staff    uuid := gen_random_uuid();
  v_manager  uuid := gen_random_uuid();
  v_category uuid := gen_random_uuid();
  v_hidden   uuid := gen_random_uuid();
  v_item     uuid := gen_random_uuid();
  v_size     uuid := gen_random_uuid();  -- counted stock: 5
  v_tea      uuid := gen_random_uuid();  -- never runs out
  v_name     text := 'Permission test ' || left(gen_random_uuid()::text, 8);  -- unique, so real orders never affect the counts
  v_order    uuid;
  v_number   text;
  v_total    integer;
  v_n        integer;
  v_text     text;
  v_passed   integer := 0;
begin
  -- ------------------------------------------------------------ test data ----
  insert into auth.users (id, email) values
    (v_customer, 'customer-' || v_customer || '@harbour.test'),
    (v_staff,    'staff-'    || v_staff    || '@harbour.test'),
    (v_manager,  'manager-'  || v_manager  || '@harbour.test');
  insert into public.staff (user_id, role, display_name) values
    (v_staff, 'staff', 'Test staff'),
    (v_manager, 'manager', 'Test manager');

  insert into public.categories (id, name, sort_order) values
    (v_category, 'Test ' || left(v_category::text, 8), 999),
    (v_hidden, 'Hidden test ' || left(v_hidden::text, 8), 999);
  update public.categories set is_active = false where id = v_hidden;
  insert into public.menu_items (id, category_id, name) values (v_item, v_category, 'Test dish');
  insert into public.item_sizes (id, item_id, label, price_pesewas, track_stock, stock) values
    (v_size, v_item, 'Test size', 2500, true, 5),
    (v_tea, v_item, 'Test tea', 1000, false, 0);

  -- Open all day and taking orders, for this test only.
  update public.cafe_settings set accepting_orders = true where id;
  update public.opening_hours set is_open = true, opens_at = '00:00', closes_at = '23:59:59' where true;

  -- --------------------------------------------------------------- visitor ----
  execute 'set local role anon';
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claims', '{"role":"anon"}', true);

  select count(*) into v_n from public.categories where id in (v_category, v_hidden);
  if v_n <> 1 then raise exception 'FAIL: a visitor should see the active test category only, saw %', v_n; end if;
  v_passed := v_passed + 1;

  select count(*) into v_n from public.item_sizes where id = v_size;
  if v_n <> 1 then raise exception 'FAIL: a visitor should be able to read the menu'; end if;
  v_passed := v_passed + 1;

  begin
    perform count(*) from public.orders;
    raise exception 'FAIL: a visitor must not be able to read orders';
  exception when insufficient_privilege then v_passed := v_passed + 1;
  end;

  begin
    perform count(*) from public.staff;
    raise exception 'FAIL: a visitor must not be able to read the staff list';
  exception when insufficient_privilege then v_passed := v_passed + 1;
  end;

  begin
    perform * from public.place_order('Visitor', '+233200000001', null, '[]'::jsonb);
    raise exception 'FAIL: a visitor must not be able to call place_order directly';
  exception when insufficient_privilege then v_passed := v_passed + 1;
  end;

  begin
    update public.item_sizes set price_pesewas = 1 where id = v_size;
    raise exception 'FAIL: a visitor must not be able to change a price';
  exception when insufficient_privilege then v_passed := v_passed + 1;
  end;

  begin
    update public.cafe_settings set accepting_orders = false where id;
    raise exception 'FAIL: a visitor must not be able to pause orders';
  exception when insufficient_privilege then v_passed := v_passed + 1;
  end;

  -- ------------------------------------------------- the server places orders ----
  execute 'reset role';
  execute 'set local role service_role';

  select order_id, order_number, total_pesewas into v_order, v_number, v_total
    from public.place_order(v_name, '+233200000001', 'test',
      jsonb_build_array(jsonb_build_object('size_id', v_size, 'quantity', 2, 'price_pesewas', 1)));
  if v_total <> 5000 then raise exception 'FAIL: place_order must use the database price (expected 5000, got %)', v_total; end if;
  v_passed := v_passed + 1;

  select stock into v_n from public.item_sizes where id = v_size;
  if v_n <> 3 then raise exception 'FAIL: placing 2 should leave 3 in stock, left %', v_n; end if;
  v_passed := v_passed + 1;

  begin
    perform * from public.place_order(v_name, '+233200000001', null,
      jsonb_build_array(jsonb_build_object('size_id', v_tea, 'quantity', 1),
                        jsonb_build_object('size_id', v_size, 'quantity', 4)));
    raise exception 'FAIL: ordering more than is in stock must be refused';
  exception when raise_exception then
    get stacked diagnostics v_text = message_text;
    if v_text not like 'OUT_OF_STOCK:%' then raise; end if;
    v_passed := v_passed + 1;
  end;

  select count(*) into v_n from public.orders where customer_name = v_name;
  if v_n <> 1 then raise exception 'FAIL: a refused order must leave nothing behind (found % orders)', v_n; end if;
  v_passed := v_passed + 1;

  update public.cafe_settings set accepting_orders = false where id;
  begin
    perform * from public.place_order(v_name, '+233200000001', null,
      jsonb_build_array(jsonb_build_object('size_id', v_tea, 'quantity', 1)));
    raise exception 'FAIL: orders must be refused while paused';
  exception when raise_exception then
    get stacked diagnostics v_text = message_text;
    if v_text <> 'ORDERS_PAUSED' then raise; end if;
    v_passed := v_passed + 1;
  end;
  update public.cafe_settings set accepting_orders = true where id;

  -- ------------------------------------------------- signed in, not staff ----
  execute 'reset role';
  execute 'set local role authenticated';
  perform set_config('request.jwt.claim.sub', v_customer::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_customer, 'role', 'authenticated')::text, true);

  select count(*) into v_n from public.orders;
  if v_n <> 0 then raise exception 'FAIL: a signed-in customer must not see any orders, saw %', v_n; end if;
  v_passed := v_passed + 1;

  select count(*) into v_n from public.staff;
  if v_n <> 0 then raise exception 'FAIL: a signed-in customer must not see the staff list, saw %', v_n; end if;
  v_passed := v_passed + 1;

  begin
    insert into public.staff (user_id, role, display_name) values (v_customer, 'manager', 'Me');
    raise exception 'FAIL: a customer must not be able to make themselves staff';
  exception when insufficient_privilege then v_passed := v_passed + 1;
  end;

  begin
    perform public.set_order_status(v_order, 'preparing');
    raise exception 'FAIL: a customer must not be able to change an order';
  exception when raise_exception then
    get stacked diagnostics v_text = message_text;
    if v_text <> 'NOT_STAFF' then raise; end if;
    v_passed := v_passed + 1;
  end;

  begin
    perform public.adjust_stock(v_size, 99, 'restock');
    raise exception 'FAIL: a customer must not be able to change stock';
  exception when raise_exception then
    get stacked diagnostics v_text = message_text;
    if v_text <> 'NOT_STAFF' then raise; end if;
    v_passed := v_passed + 1;
  end;

  update public.item_sizes set price_pesewas = 1 where id = v_size;
  get diagnostics v_n = row_count;
  if v_n <> 0 then raise exception 'FAIL: a customer must not be able to change a price'; end if;
  v_passed := v_passed + 1;

  begin
    insert into public.categories (name) values ('Customer category');
    raise exception 'FAIL: a customer must not be able to add to the menu';
  exception when insufficient_privilege then v_passed := v_passed + 1;
  end;

  -- ----------------------------------------------------------------- staff ----
  perform set_config('request.jwt.claim.sub', v_staff::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_staff, 'role', 'authenticated')::text, true);

  select count(*) into v_n from public.orders where id = v_order;
  if v_n <> 1 then raise exception 'FAIL: staff should see orders'; end if;
  v_passed := v_passed + 1;

  select count(*) into v_n from public.categories where id = v_hidden;
  if v_n <> 1 then raise exception 'FAIL: staff should see hidden menu sections'; end if;
  v_passed := v_passed + 1;

  select count(*) into v_n from public.staff;
  if v_n <> 1 then raise exception 'FAIL: staff should see only their own staff row, saw %', v_n; end if;
  v_passed := v_passed + 1;

  begin
    perform public.set_order_status(v_order, 'ready');
    raise exception 'FAIL: an order must not skip from received to ready';
  exception when raise_exception then
    get stacked diagnostics v_text = message_text;
    if v_text <> 'INVALID_STATUS_CHANGE' then raise; end if;
    v_passed := v_passed + 1;
  end;

  perform public.set_order_status(v_order, 'preparing');
  select count(*) into v_n from public.orders where id = v_order and status = 'preparing';
  if v_n <> 1 then raise exception 'FAIL: staff should be able to move an order to preparing'; end if;
  v_passed := v_passed + 1;

  begin
    update public.orders set total_pesewas = 1 where id = v_order;
    raise exception 'FAIL: staff must not be able to edit an order total';
  exception when insufficient_privilege then v_passed := v_passed + 1;
  end;

  begin
    update public.item_sizes set stock = 999 where id = v_size;
    raise exception 'FAIL: staff must not be able to set stock without it being logged';
  exception when insufficient_privilege then v_passed := v_passed + 1;
  end;

  begin
    update public.staff set role = 'manager' where user_id = v_staff;
    raise exception 'FAIL: staff must not be able to promote themselves';
  exception when insufficient_privilege then v_passed := v_passed + 1;
  end;

  update public.item_sizes set price_pesewas = 1 where id = v_size;
  get diagnostics v_n = row_count;
  if v_n <> 0 then raise exception 'FAIL: staff must not be able to change a price'; end if;
  v_passed := v_passed + 1;

  update public.cafe_settings set accepting_orders = false where id;
  get diagnostics v_n = row_count;
  if v_n <> 0 then raise exception 'FAIL: staff must not be able to pause orders'; end if;
  v_passed := v_passed + 1;

  perform public.adjust_stock(v_size, 20, 'restock');
  select count(*) into v_n from public.stock_changes
   where size_id = v_size and reason = 'restock' and change = 17 and changed_by = v_staff;
  if v_n <> 1 then raise exception 'FAIL: a restock should be logged with who did it'; end if;
  v_passed := v_passed + 1;

  -- Cancelling returns the 2 ordered to stock: 20 + 2 = 22.
  perform public.set_order_status(v_order, 'cancelled');
  select stock into v_n from public.item_sizes where id = v_size;
  if v_n <> 22 then raise exception 'FAIL: cancelling should put stock back (expected 22, got %)', v_n; end if;
  v_passed := v_passed + 1;

  begin
    perform public.set_order_status(v_order, 'preparing');
    raise exception 'FAIL: a cancelled order must not change again';
  exception when raise_exception then
    get stacked diagnostics v_text = message_text;
    if v_text <> 'ORDER_FINISHED' then raise; end if;
    v_passed := v_passed + 1;
  end;

  -- --------------------------------------------------------------- manager ----
  perform set_config('request.jwt.claim.sub', v_manager::text, true);
  perform set_config('request.jwt.claims', json_build_object('sub', v_manager, 'role', 'authenticated')::text, true);

  update public.item_sizes set price_pesewas = 2600 where id = v_size;
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'FAIL: a manager should be able to change a price'; end if;
  v_passed := v_passed + 1;

  update public.cafe_settings set accepting_orders = false where id;
  get diagnostics v_n = row_count;
  if v_n <> 1 then raise exception 'FAIL: a manager should be able to pause orders'; end if;
  v_passed := v_passed + 1;

  select count(*) into v_n from public.staff where user_id in (v_staff, v_manager);
  if v_n <> 2 then raise exception 'FAIL: a manager should see the staff list'; end if;
  v_passed := v_passed + 1;

  begin
    update public.item_sizes set stock = 999 where id = v_size;
    raise exception 'FAIL: even a manager must not set stock without it being logged';
  exception when insufficient_privilege then v_passed := v_passed + 1;
  end;

  begin
    delete from public.orders where id = v_order;
    raise exception 'FAIL: even a manager must not be able to delete orders';
  exception when insufficient_privilege then v_passed := v_passed + 1;
  end;

  begin
    perform public.reset_demo_data();
    raise exception 'FAIL: nobody signed in may run the nightly demo reset';
  exception when insufficient_privilege then v_passed := v_passed + 1;
  end;

  execute 'reset role';
  raise exception 'PASS: all % checks passed (test data removed)', v_passed;
end
$test$;
