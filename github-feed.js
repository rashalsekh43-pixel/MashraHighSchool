import {parseIssue,feedURL as url} from './public/feed.mjs';
export async function githubFeed() {
  const cache = caches.default;
  const cached = await cache.match(url);
  if (cached) return cached;
  const result = await fetch(url, {headers:{'User-Agent':'MashraHighSchool-Pages','Accept':'application/vnd.github+json'}});
  if (!result.ok) return Response.json({github:true,unavailable:true,entries:[]});
  const entries = (await result.json()).map(parseIssue).filter(Boolean);
  const response = Response.json({github:true,entries},{headers:{'Cache-Control':'public, max-age=90'}});
  await cache.put(url,response.clone());
  return response;
}
