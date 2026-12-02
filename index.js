import fs from "fs/promises";
import path from "path";

import autoprefixer from "autoprefixer";
import { subsetFonts } from "font-subsetter";
import { minify } from "html-minifier-terser";
import postcss from "postcss";
import * as sass from "sass-embedded";

import faq from "./src/faq/index.js";
import lotus from "./src/lotus/index.js";

const clean = async () => {
  await fs.mkdir("./dist", { recursive: true });

  const files = await fs.readdir("./dist");

  const promises = files.map(async (file) => {
    await fs.rm(path.join("./dist", file), { recursive: true });
  });

  await Promise.all(promises);
};

const filesystemMetadata = new Set([".DS_Store", "Thumbs.db", "desktop.ini"]);

async function copy(src, dest) {
  const [files] = await Promise.all([
    fs.readdir(src, { withFileTypes: true }),
    fs.mkdir(dest, { recursive: true }),
  ]);

  await Promise.all(
    files.map(async (file) => {
      if (filesystemMetadata.has(file.name)) return;

      const _src = path.join(src, file.name);
      const _dest = path.join(dest, file.name);

      if (file.isDirectory()) await copy(_src, _dest);
      else await fs.copyFile(_src, _dest);
    })
  );
}

const careerStart = new Date(2018, 3, 1); // April 2018, including prior internship
const yearsOfExperience = Math.round((Date.now() - careerStart) / (365.25 * 24 * 60 * 60 * 1000));

const faqLastUpdated = new Date().toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Singapore",
});

const generateHtml = async (cssObj, jsObj) => {
  const [inputHtml, faqHtml] = await Promise.all([
    fs.readFile("./src/index.html", { encoding: "utf-8" }),
    faq.createFaqHtml(),
  ]);

  const outputHtml = inputHtml
    .replace("<!-- faq.html -->", faqHtml)
    //
    .replace("/* critical.scss */", cssObj.critical)
    .replace("/* critical-dark.scss */", cssObj.criticalDark)
    .replace("/* lotus-critical.scss */", cssObj.criticalLotus)
    .replace("/* ie9.scss */", cssObj.ie9)
    .replace("/* noscript.scss */", cssObj.noscript)
    .replaceAll("/* years-of-experience */", yearsOfExperience)
    .replace("/* faq-last-updated */", faqLastUpdated)
    //
    .replace("// theme.js", jsObj.theme)
    .replace("// hydrate.js", jsObj.hydrate);

  const minifiedHtml = await minify(outputHtml, {
    collapseWhitespace: true,
    collapseInlineTagWhitespace: true,
    decodeEntities: true,
    removeComments: true,
  });

  const minifiedHtmlWithWhitespace = minifiedHtml
    .replaceAll("<aa", " <a")
    .replaceAll("</aa>", "</a> ")
    .replaceAll("</a> .", "</a>.");

  await fs.writeFile("./dist/index.html", minifiedHtmlWithWhitespace);

  return minifiedHtml;
};

const generateCss = async () => {
  const paths = [
    "./src/styles/critical.scss",
    "./src/styles/deferrable.scss",
    "./src/styles/dark-critical.scss",
    "./src/styles/dark-deferrable.scss",
    "./src/styles/lotus-critical.scss",
    "./src/styles/ie9.scss",
    "./src/styles/noscript.scss",
  ];

  const [critical, deferrable, criticalDark, deferrableDark, criticalLotus, ie9, noscript] =
    await Promise.all(paths.map((path) => sass.compileAsync(path))).then((results) =>
      results.map((result, index) =>
        postcss(autoprefixer()).process(result.css, { from: paths[index] })
      )
    );

  await fs.writeFile("./dist/index.css", deferrable.css);
  await fs.writeFile("./dist/index-dark.css", deferrableDark.css);

  return { critical, deferrable, criticalDark, deferrableDark, criticalLotus, ie9, noscript };
};

const generateJavaScript = async () => {
  const [theme, hydrate, index, paperTile] = await Promise.all([
    fs.readFile("./src/scripts/theme.js", { encoding: "utf-8" }),
    fs.readFile("./src/scripts/hydrate.js", { encoding: "utf-8" }),
    fs.readFile("./src/scripts/index.js", { encoding: "utf-8" }),
    lotus.readPaperTile(),
  ]);

  await fs.writeFile("./dist/index.js", index);

  return {
    theme: theme.replace("/* lotus-paper-tile */", paperTile),
    hydrate,
  };
};

const generateSitemap = async (html) => {
  const origin = "https://jialiang.github.io";
  const base = `${origin}/`;

  const paths = new Set(["/"]);

  for (const [, href] of html.matchAll(/href="([^"]+)"/g)) {
    if (!URL.canParse(href, base)) continue;

    const url = new URL(href, base);

    if (url.hostname !== "jialiang.github.io") continue;

    const lastSegment = url.pathname.split("/").pop();
    const isAsset = lastSegment.includes(".") && !lastSegment.toLowerCase().endsWith(".pdf");
    if (isAsset) continue;

    paths.add(url.pathname);
  }

  const lastmod = new Date().toISOString().slice(0, 10);

  const parts = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ];

  for (const pathname of [...paths].sort()) {
    const lastmodTag = pathname === "/" ? `<lastmod>${lastmod}</lastmod>` : "";
    parts.push(`<url><loc>${origin}${pathname}</loc>${lastmodTag}</url>`);
  }

  parts.push("</urlset>");

  await fs.writeFile("./dist/sitemap.xml", parts.join(""));
};

const generateFonts = async (html, cssObj) => {
  const { criticalDark, deferrableDark, criticalLotus, ...lightCssObj } = cssObj;
  const lightCss = Object.values(lightCssObj);
  const darkCss = [...lightCss, criticalDark, deferrableDark];
  const lotusCss = [...darkCss, criticalLotus];

  await subsetFonts({
    html,
    stylesheets: [lightCss.join("\n"), darkCss.join("\n"), lotusCss.join("\n")],
    families: {
      "Noto Sans JP": "noto-sans-jp",
      "Noto Sans JP Critical": { name: "noto-sans-jp-critical", source: "noto-sans-jp" },
      "Chihaya Jun": "chihaya-jun",
    },
    extraCharacters: {
      "noto-sans-jp-regular":
        "1234567890 DNS lookup HTML fetch First contentful paint done at ms (took\u00a0).",
    },
    sourceDirectory: "./src/fonts/originals",
    outputDirectory: "./dist/fonts",
  });
};

const base64Fonts = async () => {
  const [html, notoSansJPCriticalRegularBase64, notoSansJPCriticalBoldBase64] = await Promise.all([
    fs.readFile("./dist/index.html", { encoding: "utf-8" }),
    fs.readFile("./dist/fonts/noto-sans-jp-critical-regular.woff2", { encoding: "base64" }),
    fs.readFile("./dist/fonts/noto-sans-jp-critical-bold.woff2", { encoding: "base64" }),
  ]);

  await fs.writeFile(
    "./dist/index.html",
    html
      .replace("<--noto-sans-jp-critical-regular.woff2-->", notoSansJPCriticalRegularBase64)
      .replace("<--noto-sans-jp-critical-bold.woff2-->", notoSansJPCriticalBoldBase64)
  );
};

const timeTask = async (task, level = 0, args = []) => {
  const start = performance.now();

  const result = await task(...args);

  const duration = performance.now() - start;
  console.log(`${" ".repeat(level * 2)}Task ${task.name} took ${Math.round(duration)}ms.`);

  return result;
};

const build = async () => {
  const start = performance.now();

  await timeTask(clean);

  const main = async () => {
    const [cssObj, jsObj] = await Promise.all([
      timeTask(generateCss, 2),
      timeTask(generateJavaScript, 2),
    ]);

    const htmlStr = await timeTask(generateHtml, 1, [cssObj, jsObj]);

    await timeTask(generateSitemap, 1, [htmlStr]);
    await timeTask(generateFonts, 1, [htmlStr, cssObj]);
    await timeTask(base64Fonts, 1);
  };

  await Promise.all([
    main(),
    timeTask(copy, 0, ["./static", "./dist"]),
    timeTask(lotus.generateLotusBackgrounds),
  ]);

  console.log(`\nTook ${Math.round(performance.now() - start)}ms to build.\n`);

  process.stdout.write("\u0007");
};

build().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
