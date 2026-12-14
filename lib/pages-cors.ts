// Public read-only feeds are available to the official GitHub Pages frontend.
// No session credentials or private endpoints are exposed.
export function pagesCors(response:Response):Response {
 const headers=new Headers(response.headers);
 headers.set('Access-Control-Allow-Origin','https://bsborden96.github.io');
 return new Response(response.body,{status:response.status,statusText:response.statusText,headers});
}
