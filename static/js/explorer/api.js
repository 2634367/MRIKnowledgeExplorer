/* The explorer's calls to /api/explorer/*, through the template's Api (cookie,
 * errors, the signed-out redirect). */

export async function manifest() {
  return Api.request('/api/explorer/manifest');
}

export async function doc(key) {
  return Api.request('/api/explorer/docs/' + encodeURIComponent(key));
}

export async function cards() {
  return (await Api.request('/api/explorer/cards')).cards;
}
