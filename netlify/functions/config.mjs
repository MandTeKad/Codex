// Hands the browser the Supabase project URL and its public (anon) key.
// Both are set by you in Netlify > Project configuration > Environment variables.
// The anon key is designed to be public; row-level security in the database
// decides what each visitor may read or change.
export default async () => {
  const url = process.env.SUPABASE_URL || "";
  const key = process.env.SUPABASE_ANON_KEY || "";
  return new Response(JSON.stringify({ url, key }), {
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
};

export const config = { path: "/api/config" };
