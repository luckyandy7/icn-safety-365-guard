import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const currentFilePath = fileURLToPath(import.meta.url);
const currentDirPath = path.dirname(currentFilePath);
const rootDirPath = path.resolve(currentDirPath, "..");
const releaseDirPath = path.join(rootDirPath, "release");
const packageDirPath = path.join(releaseDirPath, "icn-safety-365-guard");
const zipFilePath = path.join(releaseDirPath, "icn-safety-365-guard-deploy.zip");

const requiredPaths = [
  path.join(rootDirPath, "dist"),
  path.join(rootDirPath, "package.json"),
  path.join(rootDirPath, "package-lock.json"),
  path.join(rootDirPath, "README.md")
];

for (const targetPath of requiredPaths) {
  if (!existsSync(targetPath)) {
    throw new Error(`배포 패키지를 만들 수 없습니다. 누락 파일: ${path.relative(rootDirPath, targetPath)}`);
  }
}

rmSync(releaseDirPath, { recursive: true, force: true });
mkdirSync(packageDirPath, { recursive: true });

cpSync(path.join(rootDirPath, "dist"), path.join(packageDirPath, "dist"), { recursive: true });
cpSync(path.join(rootDirPath, "package.json"), path.join(packageDirPath, "package.json"));
cpSync(path.join(rootDirPath, "package-lock.json"), path.join(packageDirPath, "package-lock.json"));
cpSync(path.join(rootDirPath, "README.md"), path.join(packageDirPath, "README.md"));

execFileSync("zip", ["-rq", zipFilePath, "icn-safety-365-guard"], {
  cwd: releaseDirPath,
  stdio: "inherit"
});

console.log(`Deploy zip created at ${zipFilePath}`);
