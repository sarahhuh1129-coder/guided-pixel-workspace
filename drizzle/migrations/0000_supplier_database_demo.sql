create table public.suppliers (
  supplier_id text primary key, supplier_name text, location_area text, city text, country text, service_areas text, website_url text,
  actively_seeking_work text, work_status text, accepting_enquiries text, active_jobs numeric, queued_jobs numeric, team_size numeric,
  avg_response_hours numeric, response_sample_count numeric, last_updated_utc timestamptz, updated_by text, data_status text,
  record_source text not null default 'demo' check (record_source in ('demo','live')), db_saved_at timestamptz not null default now()
);
grant select on public.suppliers to anon, authenticated;
grant all on public.suppliers to service_role;
alter table public.suppliers enable row level security;
create policy "Public can read supplier records" on public.suppliers for select to anon, authenticated using (true);

create table public.supplier_capabilities (
  capability_id text primary key, supplier_id text not null references public.suppliers(supplier_id) on delete cascade,
  furniture_type text, construction_type text, material text, finish text, colours text,
  min_width_mm numeric, max_width_mm numeric, min_height_mm numeric, max_height_mm numeric, min_depth_mm numeric, max_depth_mm numeric,
  supported_features text, exclusions text, measurement_requirement text, typical_production_min_days numeric, typical_production_max_days numeric,
  offer_status text, last_updated_utc timestamptz, data_status text,
  record_source text not null default 'demo' check (record_source in ('demo','live')), db_saved_at timestamptz not null default now()
);
grant select on public.supplier_capabilities to anon, authenticated;
grant all on public.supplier_capabilities to service_role;
alter table public.supplier_capabilities enable row level security;
create policy "Public can read supplier records" on public.supplier_capabilities for select to anon, authenticated using (true);

create table public.supplier_materials (
  material_record_id text primary key, supplier_id text not null references public.suppliers(supplier_id) on delete cascade,
  material text, availability text, quantity_available numeric, quantity_unit text, thickness_mm numeric, sourcing_min_days numeric, sourcing_max_days numeric,
  expected_restock_date date, substitution_allowed text, last_updated_utc timestamptz, notes text, data_status text,
  record_source text not null default 'demo' check (record_source in ('demo','live')), db_saved_at timestamptz not null default now()
);
grant select on public.supplier_materials to anon, authenticated;
grant all on public.supplier_materials to service_role;
alter table public.supplier_materials enable row level security;
create policy "Public can read supplier records" on public.supplier_materials for select to anon, authenticated using (true);

create table public.supplier_availability (
  slot_id text primary key, supplier_id text not null references public.suppliers(supplier_id) on delete cascade,
  start_window_from date, start_window_to date, timezone text, eligible_project_type text, total_start_slots numeric, booked_start_slots numeric,
  slot_status text, taking_reservations text, reservation_expiry_utc timestamptz, last_updated_utc timestamptz, notes text, data_status text,
  open_start_slots numeric generated always as (total_start_slots - booked_start_slots) stored,
  record_source text not null default 'demo' check (record_source in ('demo','live')), db_saved_at timestamptz not null default now()
);
grant select on public.supplier_availability to anon, authenticated;
grant all on public.supplier_availability to service_role;
alter table public.supplier_availability enable row level security;
create policy "Public can read supplier records" on public.supplier_availability for select to anon, authenticated using (true);

create table public.supplier_performance (
  performance_id text primary key, supplier_id text not null references public.suppliers(supplier_id) on delete cascade,
  period_start date, period_end date, completed_projects numeric, total_production_days numeric, delivered_on_time numeric,
  reviews_count numeric, rating_points_total numeric, rating_scale_max numeric, review_source text, review_evidence_url text, verification_status text,
  avg_quote_hours numeric, quote_sample_count numeric, last_updated_utc timestamptz, data_status text,
  avg_production_days numeric generated always as (case when completed_projects > 0 then total_production_days / completed_projects end) stored,
  avg_customer_rating numeric generated always as (case when reviews_count > 0 then rating_points_total / reviews_count end) stored,
  on_time_delivery_rate numeric generated always as (case when completed_projects > 0 then delivered_on_time / completed_projects end) stored,
  record_source text not null default 'demo' check (record_source in ('demo','live')), db_saved_at timestamptz not null default now()
);
grant select on public.supplier_performance to anon, authenticated;
grant all on public.supplier_performance to service_role;
alter table public.supplier_performance enable row level security;
create policy "Public can read supplier records" on public.supplier_performance for select to anon, authenticated using (true);

create table public.supplier_commercial (
  supplier_id text primary key references public.suppliers(supplier_id) on delete cascade, currency text, min_project_value numeric, vat_registered text,
  price_guidance_includes_vat text, deposit_percent numeric, design_fee numeric, included_revision_rounds numeric, delivery_offered text,
  delivery_min_days numeric, delivery_max_days numeric, delivery_fee_basis text, installation_offered text, pickup_available text,
  warranty_months numeric, terms_url text, last_updated_utc timestamptz, data_status text,
  record_source text not null default 'demo' check (record_source in ('demo','live')), db_saved_at timestamptz not null default now()
);
grant select on public.supplier_commercial to anon, authenticated;
grant all on public.supplier_commercial to service_role;
alter table public.supplier_commercial enable row level security;
create policy "Public can read supplier records" on public.supplier_commercial for select to anon, authenticated using (true);

create table public.supplier_portfolio (
  portfolio_id text primary key, supplier_id text not null references public.suppliers(supplier_id) on delete cascade,
  capability_id text references public.supplier_capabilities(capability_id) on delete set null,
  project_title text, material text, style text, image_url text, model_3d_url text, display_permission text, last_updated_utc timestamptz, data_status text,
  record_source text not null default 'demo' check (record_source in ('demo','live')), db_saved_at timestamptz not null default now()
);
grant select on public.supplier_portfolio to anon, authenticated;
grant all on public.supplier_portfolio to service_role;
alter table public.supplier_portfolio enable row level security;
create policy "Public can read supplier records" on public.supplier_portfolio for select to anon, authenticated using (true);

-- Private contact details: no customer access at all.
create table public.supplier_contacts (
  supplier_id text primary key references public.suppliers(supplier_id) on delete cascade,
  contact_email text, contact_name text,
  record_source text not null default 'demo', db_saved_at timestamptz not null default now()
);
grant all on public.supplier_contacts to service_role;
alter table public.supplier_contacts enable row level security;

insert into public.suppliers (supplier_id, supplier_name, location_area, city, country, service_areas, website_url, actively_seeking_work, work_status, accepting_enquiries, active_jobs, queued_jobs, team_size, avg_response_hours, response_sample_count, last_updated_utc, updated_by, data_status) values
('DEMO001','Demo Oak Workshop','Hackney','London','UK','London','https://workshop1.example','Yes','Available','Yes',2,1,3,6,20,'2026-11-05 09:00:00+00','demo_supplier_1','DEMO - fictional'),
('DEMO002','Demo Metal Studio','Southwark','London','UK','London','https://workshop2.example','Selective','Limited capacity','Yes',3,2,2,12,12,'2026-11-05 09:00:00+00','demo_supplier_2','DEMO - fictional'),
('DEMO003','Demo Modular Makers','Waltham Forest','London','UK','London','https://workshop3.example','Yes','Available','Yes',1,0,4,4,30,'2026-11-05 09:00:00+00','demo_supplier_3','DEMO - fictional'),
('DEMO004','Demo Fitted Furniture','Islington','London','UK','London','https://workshop4.example','No','Fully booked','Yes',5,4,5,24,18,'2026-11-02 10:00:00+00','demo_supplier_4','DEMO - fictional'),
('DEMO005','Demo Mixed Material Studio','Croydon','London','UK','Croydon; Bromley','https://workshop5.example','No','Temporarily paused','No',0,0,2,48,4,'2026-10-20 10:00:00+00','demo_supplier_5','DEMO - fictional'),
('DEMO006','Demo Small Space Makers','Camden','London','UK','London','https://workshop6.example','Selective','Limited capacity','Yes',2,1,2,8,14,'2026-11-05 09:00:00+00','demo_supplier_6','DEMO - fictional');

insert into public.supplier_capabilities (capability_id, supplier_id, furniture_type, construction_type, material, finish, colours, min_width_mm, max_width_mm, min_height_mm, max_height_mm, min_depth_mm, max_depth_mm, supported_features, exclusions, measurement_requirement, typical_production_min_days, typical_production_max_days, offer_status, last_updated_utc, data_status) values
('CAP11','DEMO001','Shelving','Freestanding','Oak','Clear finish','Natural; white',400,2200,400,2400,200,600,'Open shelves','No curved panels','Customer dimensions subject to review',10,18,'Offered','2026-11-05 09:00:00+00','DEMO - fictional'),
('CAP12','DEMO001','Storage cabinet','Freestanding','Oak','Clear finish','Natural; white',400,2200,400,2400,200,600,'Doors and adjustable shelves','No curved panels','Customer dimensions subject to review',10,18,'Offered','2026-11-05 09:00:00+00','DEMO - fictional'),
('CAP21','DEMO002','Shelving','Freestanding','Steel','Powder coat','Black; white',400,1800,400,2400,200,600,'Open shelves','No timber joinery','Customer dimensions subject to review',14,24,'Offered','2026-11-05 09:00:00+00','DEMO - fictional'),
('CAP22','DEMO002','Storage cabinet','Freestanding','Steel','Powder coat','Black; white',400,1800,400,2400,200,600,'Doors and adjustable shelves','No timber joinery','Customer dimensions subject to review',14,24,'Offered','2026-11-05 09:00:00+00','DEMO - fictional'),
('CAP31','DEMO003','Shelving','Freestanding','Birch plywood','Clear finish','Natural; white',400,2400,400,2400,200,600,'Open shelves','No curved panels','Customer dimensions subject to review',7,12,'Offered','2026-11-05 09:00:00+00','DEMO - fictional'),
('CAP32','DEMO003','Storage cabinet','Freestanding','Birch plywood','Clear finish','Natural; white',400,2400,400,2400,200,600,'Doors and adjustable shelves','No curved panels','Customer dimensions subject to review',7,12,'Offered','2026-11-05 09:00:00+00','DEMO - fictional'),
('CAP41','DEMO004','Shelving','Fitted','Oak veneer','Painted','Natural; white',400,2800,400,2400,200,600,'Open shelves','No curved panels','Site measurement required',21,35,'Offered','2026-11-05 09:00:00+00','DEMO - fictional'),
('CAP42','DEMO004','Storage cabinet','Fitted','Oak veneer','Painted','Natural; white',400,2800,400,2400,200,600,'Doors and adjustable shelves','No curved panels','Site measurement required',21,35,'Offered','2026-11-05 09:00:00+00','DEMO - fictional'),
('CAP51','DEMO005','Shelving','Freestanding','Oak and steel','Clear finish','Natural; white',400,2000,400,2400,200,600,'Open shelves','No curved panels','Customer dimensions subject to review',18,28,'Paused','2026-11-05 09:00:00+00','DEMO - fictional'),
('CAP52','DEMO005','Storage cabinet','Freestanding','Oak and steel','Clear finish','Natural; white',400,2000,400,2400,200,600,'Doors and adjustable shelves','No curved panels','Customer dimensions subject to review',18,28,'Paused','2026-11-05 09:00:00+00','DEMO - fictional'),
('CAP61','DEMO006','Shelving','Freestanding','Birch plywood','Clear finish','Natural; white',400,1600,400,2400,200,600,'Open shelves','No curved panels','Customer dimensions subject to review',9,16,'Offered','2026-11-05 09:00:00+00','DEMO - fictional'),
('CAP62','DEMO006','Storage cabinet','Freestanding','Birch plywood','Clear finish','Natural; white',400,1600,400,2400,200,600,'Doors and adjustable shelves','No curved panels','Customer dimensions subject to review',9,16,'Offered','2026-11-05 09:00:00+00','DEMO - fictional');

insert into public.supplier_materials (material_record_id, supplier_id, material, availability, quantity_available, quantity_unit, thickness_mm, sourcing_min_days, sourcing_max_days, expected_restock_date, substitution_allowed, last_updated_utc, notes, data_status) values
('MAT1','DEMO001','Oak','In stock',12,'sheets',18,0,0,null,'Yes','2026-11-05 09:00:00+00','Stock is not reserved for an enquiry. Confirm suitability and quantity.','DEMO - fictional'),
('MAT2','DEMO002','Steel','Made to order',null,'linear metres',null,5,10,null,'Yes','2026-11-05 09:00:00+00','Stock is not reserved for an enquiry. Confirm suitability and quantity.','DEMO - fictional'),
('MAT3','DEMO003','Birch plywood','In stock',25,'sheets',18,0,0,null,'Yes','2026-11-05 09:00:00+00','Stock is not reserved for an enquiry. Confirm suitability and quantity.','DEMO - fictional'),
('MAT4','DEMO004','Oak veneer','Out of stock',0,'sheets',18,10,18,'2026-11-23','Yes','2026-11-02 10:00:00+00','Stock is not reserved for an enquiry. Confirm suitability and quantity.','DEMO - fictional'),
('MAT5','DEMO005','Oak and steel','Unknown',null,'sheets',18,null,null,null,'Yes','2026-10-20 10:00:00+00','Stock is not reserved for an enquiry. Confirm suitability and quantity.','DEMO - fictional'),
('MAT6','DEMO006','Birch plywood','In stock',8,'sheets',18,0,0,null,'Yes','2026-11-05 09:00:00+00','Stock is not reserved for an enquiry. Confirm suitability and quantity.','DEMO - fictional');

insert into public.supplier_availability (slot_id, supplier_id, start_window_from, start_window_to, timezone, eligible_project_type, total_start_slots, booked_start_slots, slot_status, taking_reservations, reservation_expiry_utc, last_updated_utc, notes, data_status) values
('SLOT11','DEMO001','2026-11-09','2026-11-15','Europe/London','Standard shelving or storage project',3,2,'Open','Yes',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional'),
('SLOT12','DEMO001','2026-11-16','2026-11-22','Europe/London','Standard shelving or storage project',3,1,'Open','Yes',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional'),
('SLOT13','DEMO001','2026-11-23','2026-11-29','Europe/London','Standard shelving or storage project',3,1,'Open','Yes',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional'),
('SLOT21','DEMO002','2026-11-09','2026-11-15','Europe/London','Standard shelving or storage project',2,2,'Full','Yes',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional'),
('SLOT22','DEMO002','2026-11-16','2026-11-22','Europe/London','Standard shelving or storage project',2,1,'Open','Yes',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional'),
('SLOT23','DEMO002','2026-11-23','2026-11-29','Europe/London','Standard shelving or storage project',2,1,'Open','Yes',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional'),
('SLOT31','DEMO003','2026-11-09','2026-11-15','Europe/London','Standard shelving or storage project',4,1,'Open','Yes',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional'),
('SLOT32','DEMO003','2026-11-16','2026-11-22','Europe/London','Standard shelving or storage project',4,1,'Open','Yes',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional'),
('SLOT33','DEMO003','2026-11-23','2026-11-29','Europe/London','Standard shelving or storage project',4,1,'Open','Yes',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional'),
('SLOT41','DEMO004','2026-11-09','2026-11-15','Europe/London','Standard shelving or storage project',3,3,'Full','No',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional'),
('SLOT42','DEMO004','2026-11-16','2026-11-22','Europe/London','Standard shelving or storage project',3,3,'Full','No',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional'),
('SLOT43','DEMO004','2026-11-23','2026-11-29','Europe/London','Standard shelving or storage project',3,3,'Full','No',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional'),
('SLOT51','DEMO005','2026-11-09','2026-11-15','Europe/London','Standard shelving or storage project',0,0,'Paused','Yes',null,'2026-11-05 09:00:00+00','Workshop temporarily paused','DEMO - fictional'),
('SLOT52','DEMO005','2026-11-16','2026-11-22','Europe/London','Standard shelving or storage project',0,0,'Paused','Yes',null,'2026-11-05 09:00:00+00','Workshop temporarily paused','DEMO - fictional'),
('SLOT53','DEMO005','2026-11-23','2026-11-29','Europe/London','Standard shelving or storage project',0,0,'Paused','Yes',null,'2026-11-05 09:00:00+00','Workshop temporarily paused','DEMO - fictional'),
('SLOT61','DEMO006','2026-11-09','2026-11-15','Europe/London','Standard shelving or storage project',2,1,'Open','Yes',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional'),
('SLOT62','DEMO006','2026-11-16','2026-11-22','Europe/London','Standard shelving or storage project',2,1,'Open','Yes',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional'),
('SLOT63','DEMO006','2026-11-23','2026-11-29','Europe/London','Standard shelving or storage project',2,1,'Open','Yes',null,'2026-11-05 09:00:00+00','Start window only. Confirm job size, materials and capacity before booking.','DEMO - fictional');

insert into public.supplier_performance (performance_id, supplier_id, period_start, period_end, completed_projects, total_production_days, delivered_on_time, reviews_count, rating_points_total, rating_scale_max, review_source, review_evidence_url, verification_status, avg_quote_hours, quote_sample_count, last_updated_utc, data_status) values
('PERF1','DEMO001','2026-08-01','2026-10-31',12,168,11,10,47,5,'Demo supplier-uploaded review summary',null,'Unverified',24,15,'2026-11-05 09:00:00+00','DEMO - fictional'),
('PERF2','DEMO002','2026-08-01','2026-10-31',8,152,6,6,27,5,'Demo supplier-uploaded review summary',null,'Unverified',36,10,'2026-11-05 09:00:00+00','DEMO - fictional'),
('PERF3','DEMO003','2026-08-01','2026-10-31',20,180,19,16,76,5,'Demo supplier-uploaded review summary',null,'Unverified',12,24,'2026-11-05 09:00:00+00','DEMO - fictional'),
('PERF4','DEMO004','2026-08-01','2026-10-31',10,270,8,8,35,5,'Demo supplier-uploaded review summary',null,'Unverified',48,12,'2026-11-05 09:00:00+00','DEMO - fictional'),
('PERF5','DEMO005','2026-08-01','2026-10-31',0,0,0,0,0,5,'Demo supplier-uploaded review summary',null,'Unverified',null,0,'2026-11-05 09:00:00+00','DEMO - fictional'),
('PERF6','DEMO006','2026-08-01','2026-10-31',9,108,8,7,32,5,'Demo supplier-uploaded review summary',null,'Unverified',24,11,'2026-11-05 09:00:00+00','DEMO - fictional');

insert into public.supplier_commercial (supplier_id, currency, min_project_value, vat_registered, price_guidance_includes_vat, deposit_percent, design_fee, included_revision_rounds, delivery_offered, delivery_min_days, delivery_max_days, delivery_fee_basis, installation_offered, pickup_available, warranty_months, terms_url, last_updated_utc, data_status) values
('DEMO001','GBP',450,'Yes','Yes',0.2,0,2,'By arrangement',2,5,'Quoted after address and access review','By arrangement','Yes',12,null,'2026-11-05 09:00:00+00','DEMO - fictional'),
('DEMO002','GBP',650,'Yes','Yes',0.3,100,2,'By arrangement',3,7,'Quoted after address and access review','By arrangement','Yes',12,null,'2026-11-05 09:00:00+00','DEMO - fictional'),
('DEMO003','GBP',300,'Yes','Yes',0.2,0,2,'By arrangement',2,4,'Quoted after address and access review','By arrangement','Yes',12,null,'2026-11-05 09:00:00+00','DEMO - fictional'),
('DEMO004','GBP',1200,'Yes','Yes',0.3,150,2,'By arrangement',3,7,'Quoted after address and access review','Yes','Yes',12,null,'2026-11-05 09:00:00+00','DEMO - fictional'),
('DEMO005','GBP',800,'Yes','Yes',0.25,100,2,'By arrangement',null,null,'Quoted after address and access review','By arrangement','Yes',12,null,'2026-11-05 09:00:00+00','DEMO - fictional'),
('DEMO006','GBP',400,'No','Not applicable',0.2,0,2,'By arrangement',2,5,'Quoted after address and access review','By arrangement','Yes',12,null,'2026-11-05 09:00:00+00','DEMO - fictional');

insert into public.supplier_portfolio (portfolio_id, supplier_id, capability_id, project_title, material, style, image_url, model_3d_url, display_permission, last_updated_utc, data_status) values
('PORT1','DEMO001','CAP11','Example shelving concept','Oak','Contemporary',null,null,'Not supplied','2026-11-05 09:00:00+00','DEMO - fictional'),
('PORT2','DEMO002','CAP21','Example shelving concept','Steel','Industrial',null,null,'Not supplied','2026-11-05 09:00:00+00','DEMO - fictional'),
('PORT3','DEMO003','CAP31','Example shelving concept','Birch plywood','Contemporary',null,null,'Not supplied','2026-11-05 09:00:00+00','DEMO - fictional'),
('PORT4','DEMO004','CAP41','Example shelving concept','Oak veneer','Contemporary',null,null,'Not supplied','2026-11-05 09:00:00+00','DEMO - fictional'),
('PORT5','DEMO005','CAP51','Example shelving concept','Oak and steel','Contemporary',null,null,'Not supplied','2026-11-05 09:00:00+00','DEMO - fictional'),
('PORT6','DEMO006','CAP61','Example shelving concept','Birch plywood','Contemporary',null,null,'Not supplied','2026-11-05 09:00:00+00','DEMO - fictional');

insert into public.supplier_contacts (supplier_id, contact_email, contact_name) values
('DEMO001','contact@workshop1.example','Demo contact 1'),('DEMO002','contact@workshop2.example','Demo contact 2'),
('DEMO003','contact@workshop3.example','Demo contact 3'),('DEMO004','contact@workshop4.example','Demo contact 4'),
('DEMO005','contact@workshop5.example','Demo contact 5'),('DEMO006','contact@workshop6.example','Demo contact 6');