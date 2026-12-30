declare module "mjml-browser" {
  const compile: Parameters<typeof import("@templora/core/engine").renderer>[0];
  export default compile;
}
