declare module "*.module.css" {
  const estilos: Readonly<Record<string, string>>;
  export default estilos;
}

declare module "*.css" {}
