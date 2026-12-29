-- Onboarding / personal settings. See docs/requirements-settings.md.
alter table public.users
  add column diet_style text check (diet_style in ('vegan', 'vegetarian')),
  add column onboarded_at timestamptz;

-- Public reference values (dietary intake by age and sex), read only.
create policy "carbohydrate_read" on public.carbohydrate for select to anon, authenticated using (true);
create policy "energy_female_read" on public.energy_female for select to anon, authenticated using (true);
create policy "energy_male_read" on public.energy_male for select to anon, authenticated using (true);
create policy "fat_read" on public.fat for select to anon, authenticated using (true);
create policy "protein_read" on public.protein for select to anon, authenticated using (true);
