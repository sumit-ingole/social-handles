// PreToolUse hook: each post agent may only write the files it owns.
// The main session (the orchestrator) and unrelated agents are not restricted.
import { readFileSync } from "node:fs";
import { relative, resolve } from "node:path";

// Plain folder names only, so nothing can be chained onto the render command.
const post = "accounts/[\\w-]+/posts/\\d{4}/\\d{2}/[\\w-]+/";
const owns = {
  researcher: new RegExp(`^${post}sources\\.md$`),
  writer: new RegExp(`^${post}(slides\\.json|caption\\.txt)$`),
  illustrator: new RegExp(`^${post}(art/[\\w-]+\\.svg|video\\.json)$`),
  designer: /^(?!)/, // renders only
  "art-director": /^(design-system\.md|accounts\/[\w-]+\/templates\/[\w.-]+)$/,
  verifier: new RegExp(`^${post}check\\.md$`),
};
const renderOnly = new RegExp(`^npm run (-s )?render -- (${post.slice(0, -1)}|engine/examples/[\\w-]+)/?( --(video|(motion|peek) \\d{1,2}))?$`);
const mayRender = ["designer", "illustrator", "art-director"];

const block = (message) => {
  console.error(message);
  process.exit(2);
};

try {
  const { agent_type: agent, tool_name: tool, tool_input: input, cwd } = JSON.parse(readFileSync(0, "utf8"));
  if (Object.hasOwn(owns, agent ?? "")) {
    if (tool === "Bash") {
      if (!mayRender.includes(agent) || !renderOnly.test(input.command.trim())) {
        block(`Blocked for ${agent}. Only ${mayRender.join(" and ")} may use Bash, and only for: npm run render -- <folder>`);
      }
    } else {
      const root = process.env.CLAUDE_PROJECT_DIR ?? cwd;
      const path = relative(root, resolve(cwd ?? root, input.file_path ?? input.notebook_path ?? ""));
      if (!owns[agent].test(path)) block(`${agent} does not own ${path}. Report the problem instead of editing it.`);
    }
  }
} catch (error) {
  block(`file-owner hook failed: ${error.message}`);
}
