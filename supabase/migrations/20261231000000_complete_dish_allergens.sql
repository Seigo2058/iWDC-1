-- Adds to each dish the allergens its ingredients carry but its two allergen
-- rows were missing. Only fills empty slots; nothing is changed or removed.
-- The rows as they were are kept in the *_backup_20261231 tables.

create table public.allergens_generally_included_backup_20261231 as
  table public.allergens_generally_included;
create table public.allergens_possibly_included_backup_20261231 as
  table public.allergens_possibly_included;
alter table public.allergens_generally_included_backup_20261231 enable row level security;
alter table public.allergens_possibly_included_backup_20261231 enable row level security;

do $$
declare
  target text;
  r record;
  slot int;
begin
  -- "generally" first, so that "possibly" never repeats what it just gained.
  foreach target in array array['allergens_generally_included', 'allergens_possibly_included'] loop
    for r in
      with derived as (
        select fi.food_id, ia.value::int as allergy_id,
               bool_or(coalesce((to_jsonb(fi) ->> ('ingredient_' || n || '_generally_included'))::boolean, true)) as generally
        from public.food_ingredients fi
        cross join generate_series(1, 30) n
        join public."Ingredients" i on i.ingredient_id = (to_jsonb(fi) ->> ('ingredient_' || n))::int
        cross join lateral jsonb_each_text(to_jsonb(i)) ia
        where ia.key like 'allergy\_%' and ia.value is not null
        group by 1, 2
      ),
      listed as (
        select 'generally' as list, t.food_id, j.value::int as allergy_id
        from public.allergens_generally_included t
        cross join lateral jsonb_each_text(to_jsonb(t)) j
        where j.key like 'allergy\_%' and j.value is not null
        union all
        select 'possibly', t.food_id, j.value::int
        from public.allergens_possibly_included t
        cross join lateral jsonb_each_text(to_jsonb(t)) j
        where j.key like 'allergy\_%' and j.value is not null
      )
      select d.food_id, d.allergy_id
      from derived d
      where d.generally = (target = 'allergens_generally_included')
        and not exists (
          select 1 from listed l
          where l.food_id = d.food_id and l.allergy_id = d.allergy_id
            and (l.list = 'generally' or target = 'allergens_possibly_included')
        )
      order by 1, 2
    loop
      execute format('insert into public.%I (food_id) values ($1) on conflict (food_id) do nothing', target)
        using r.food_id;
      execute format(
        'select n from generate_series(1, 30) n, public.%I t
         where t.food_id = $1 and to_jsonb(t) ->> (''allergy_'' || n) is null order by n limit 1', target)
        into slot using r.food_id;
      if slot is null then
        raise exception 'no free allergen slot for food % in %', r.food_id, target;
      end if;
      execute format('update public.%I set %I = $1 where food_id = $2', target, 'allergy_' || slot)
        using r.allergy_id, r.food_id;
    end loop;
  end loop;
end $$;

-- The app now offers all 33 allergies, so a user can save more than 30.
alter table public.user_allergy
  add column if not exists allergy_31 integer references public.allergy (allergy_id),
  add column if not exists allergy_32 integer references public.allergy (allergy_id),
  add column if not exists allergy_33 integer references public.allergy (allergy_id);
