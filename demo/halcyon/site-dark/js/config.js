/* Integration point for the Halcyon API.
   Leave baseUrl empty to disconnect ordering and signup.
   The default is the local demo. A page served over HTTPS cannot call
   http://localhost:8788 from a visitor's browser. */
window.HALCYON_API = {
  baseUrl: "http://localhost:8788",
  cataloguePath: "/api/catalogue",
  checkoutPath: "/api/checkout",
  newsletterPath: "/api/newsletter",
  healthPath: "/api/health"
};
