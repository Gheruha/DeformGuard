// Emit a local test transaction using the same JSON transport as supabase-js.
import { readFileSync } from "node:fs";
const literal = value => "'" + JSON.stringify(value).replaceAll("'", "''") + "'::jsonb";
const payload = JSON.parse(readFileSync("data/releases/umka-regional-v1/dataset.json", "utf8"));
const review = JSON.parse(readFileSync("data/releases/umka-regional-v1/review.json", "utf8"));
console.log(`begin;
set local role service_role;
select public.stage_observation_dataset(${literal(payload)});
select public.stage_observation_dataset(${literal(payload)});
select public.publish_observation_dataset('${payload.id}', ${literal(review)});
select public.publish_observation_dataset('${payload.id}', ${literal(review)});
reset role;
set local role anon;
do $$ begin
  if (select count(*) from public.displacement_observations where dataset_id='${payload.id}') <> 3204
    or (select count(*) from public.displacement_observations where dataset_id='${payload.id}' and displacement_mm is null) <> 90 then
    raise exception 'Real release count or missing-value mismatch';
  end if;
end $$;
${process.argv.includes("--retain") ? "commit;" : "rollback;"}`);
