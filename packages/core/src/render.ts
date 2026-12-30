import mjml from "mjml";
import { renderer } from "./engine.js";
export const renderTemplate = renderer(mjml);
import { validatedRenderer } from "./compile.js";
export const compile = validatedRenderer(mjml);
