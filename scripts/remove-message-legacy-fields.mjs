import { readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const directories = ["data/articles", "data/notes"];
const checkOnly = process.argv.includes("--check");
const candidates = [];

for (const directory of directories) {
    try {
        const files = (await readdir(path.join(root, directory))).filter(file => file.endsWith(".json"));

        for (const file of files) {
            const filePath = path.join(root, directory, file);
            const value = JSON.parse(await readFile(filePath, "utf8"));
            if (!value || !Array.isArray(value.blocks)) continue;

            let modified = false;

            for (const block of value.blocks) {
                if (block.type === "message" && block.content) {
                    if (block.bodyHtml !== undefined) { delete block.bodyHtml; modified = true; }
                    if (block.media !== undefined) { delete block.media; modified = true; }
                    if (block.videos !== undefined) { delete block.videos; modified = true; }
                }
            }

            if (modified) {
                candidates.push({ filePath, value });
            }
        }
    } catch (e) {
        if (e.code !== 'ENOENT') throw e;
    }
}

if (checkOnly) {
    if (candidates.length) throw new Error(`Найдено устаревшее поле bodyHtml внутри message: ${candidates.length} файлов`);
    console.log("Устаревших полей message не найдено.");
    process.exit(0);
}

for (const { filePath, value } of candidates) {
    await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

console.log(`Очищены устаревшие поля message в ${candidates.length} файлах.`);