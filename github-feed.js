// Public GitHub data only. Publication requires the repository owner's GitHub login.
export function parseIssue(issue) {
  if (issue.user?.id !== 261776700 || issue.pull_request || issue.state !== 'open') return null;
  const match = /^\[MHS (notice|resource|lecture)(?: (5|6|7|8|9|10|11|12) ([\w ]+))?\] (.+)$/.exec(issue.title);
  if (!match || !issue.body?.trim()) return null;
  const [,kind,grade,subject,title] = match;
  let body = issue.body.trim();
  if (kind !== 'notice') {
    if (!grade || !URL.canParse(body) || new URL(body).protocol !== 'https:') return null;
    if (kind === 'lecture') {
      const url = new URL(body);
      if (!['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(url.hostname)) return null;
    }
  }
  return {id:issue.number,created:Date.parse(issue.created_at),kind,grade,subject,title,body};
}

export async function githubFeed() {
  const url = 'https://api.github.com/repos/rashalsekh43-pixel/MashraHighSchool/issues?state=open&creator=rashalsekh43-pixel&per_page=100';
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
