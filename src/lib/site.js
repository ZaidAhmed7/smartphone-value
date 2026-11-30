// Where the site's code lives, for the "Code and data on GitHub" link on the About screen.
//
// GitHub Pages serves a repository at https://<user>.github.io/<repository>/, so on that host the
// repository's address can be read off the page's own address: https://github.com/<user>/<repository>.
// The link therefore stays right if the repository is renamed or copied to another account.
// On any other host (a computer running `npm run dev`, another web host) the page's address says
// nothing about the repository, and the answer is ''.
export function repoFromPages({ hostname, pathname }) {
  const user = /^([a-z\d-]+)\.github\.io$/i.exec(hostname)?.[1];
  if (!user) return '';
  const first = pathname.split('/').filter(Boolean)[0];
  // no folder in the address: the account's own site, which is served from the repository <user>.github.io
  const repo = first && !/\.html?$/i.test(first) ? first : `${user}.github.io`;
  return `https://github.com/${user}/${repo}`;
}
