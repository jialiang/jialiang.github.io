import fs from "fs/promises";
import path from "path";

const sourceDirectory = "./src/lotus";
const outputDirectory = "./dist/images/lotus";

const readSource = (name) => fs.readFile(path.join(sourceDirectory, name), { encoding: "utf-8" });

const compact = (markup) => markup.replace(/>\s+</g, "><").replace(/\s+/g, " ").trim();

// Returns what is inside an art file's root <svg>: the template sets its size and viewBox.
// The art files reuse the same short IDs, so each file's IDs get its name as a prefix.
const readArt = async (name) => {
  const markup = await readSource(`${name}.svg`);
  const content = markup.slice(markup.indexOf(">") + 1, markup.lastIndexOf("<"));

  return content
    .replaceAll(' id="', ` id="${name}-`)
    .replaceAll("url(#", `url(#${name}-`)
    .replaceAll('href="#', `href="#${name}-`);
};

// The art goes in as markup, not as an <image>, which would make Firefox redraw the background.
const fillTemplate = (template, values) =>
  template.replace(/__(.*?)__/g, (_, name) => {
    if (!(name in values)) throw new Error(`template.svg: no value for __${name}__`);

    return values[name];
  });

export default {
  readPaperTile: async () => {
    const paper = await readSource("paper.svg");
    const [uri] = paper.match(/data:image\/png;base64,[A-Za-z0-9+/=]+/) ?? [];

    if (!uri) throw new Error("paper.svg: no PNG tile found");

    return uri;
  },

  generateLotusBackgrounds: async () => {
    const [template, room, glow, paper, dust] = await Promise.all([
      readSource("template.svg"),
      readArt("bg"),
      readArt("glow"),
      readArt("paper"),
      readArt("dust"),
    ]);

    const markup = fillTemplate(template, { room, glow, paper, dust });

    await fs.mkdir(outputDirectory, { recursive: true });
    await fs.writeFile(path.join(outputDirectory, "background.svg"), compact(markup));
  },
};
