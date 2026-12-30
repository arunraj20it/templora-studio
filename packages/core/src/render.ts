import { Engine } from "mrml";
import { renderer, mrmlCompiler } from "./engine.js";
import { validatedRenderer } from "./compile.js";
const compiler = mrmlCompiler(new Engine());
export const renderTemplate = renderer(compiler);
export const compile = validatedRenderer(compiler);
