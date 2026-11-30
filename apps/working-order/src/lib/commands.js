// Forgiving slash-command parser. Unknown commands become tasks, never errors.

const KNOWN = ["backlog", "move", "print", "clear", "calendar", "help", "sound", "tear"];

export const parseCommand = (raw) => {
  const line = raw.trim();
  if (!line.startsWith("/")) return { kind: "task", text: line };

  const [head, ...rest] = line.slice(1).split(/\s+/);
  const cmd = head.toLowerCase();
  const arg = rest.join(" ").trim();

  if (!KNOWN.includes(cmd)) return { kind: "task", text: line, fellBack: true };

  switch (cmd) {
    case "backlog":
      return { kind: "open-backlog" };
    case "calendar":
      return { kind: "open-calendar" };
    case "help":
      return { kind: "help" };
    case "clear":
      return { kind: "clear-queue" };
    case "tear":
      return { kind: "tear" };
    case "sound":
      return { kind: "sound", arg: arg.toLowerCase() };
    case "print":
      if (arg.toLowerCase().startsWith("backlog")) return { kind: "print-backlog" };
      return { kind: "print" };
    case "move":
      if (!arg) return { kind: "task", text: line, fellBack: true };
      if (arg.toLowerCase() === "tomorrow") return { kind: "move-tomorrow" };
      return { kind: "move-project", project: arg };
    default:
      return { kind: "task", text: line, fellBack: true };
  }
};

export const HELP_LINES = [
  "just type a task and hit enter — that's it.",
  "/backlog          open the backlog drawer",
  "/print backlog    pull backlog items into the queue",
  "/move tomorrow    push unfinished items to tomorrow",
  "/move <project>   tag items into a project",
  "/calendar         open the receipt wall",
  "/clear            clear the queue",
  "/tear             crumple today's sheet into the archive",
  "/sound off        mute the machine",
];
