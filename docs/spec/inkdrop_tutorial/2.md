AI coding agents are great at writing code, but they work best when they have a clear plan to follow.
Inkdrop gives you and your agent **a shared place** for that plan: you write the requirements, the agent fills in the details, and you review every step in a note you can read at a glance.

Watch the whole loop on a real project: [I added Liquid Glass support to KeyCastr!](https://www.youtube.com/watch?v=VvrtXVUCIyg)

## Before you start

Your agent needs access to your notes. Set up these two first:

- [**MCP server**](command://application:open-preferences?view=integrations) — lets the agent read, create, and update your notes. [Learn more](https://docs.inkdrop.app/reference/mcp-server)
- [**Agent Skills**](https://docs.inkdrop.app/reference/agent-skills) — teach the agent Inkdrop's Markdown, and add the `fill-out-template` skill used below.

## The workflow

One note per task, five steps:

1. Create a note with the [Implementation plan](inkdrop://note/template:implementation-plan) template
1. Have the agent ask you questions for the decisions
1. Review the phases
1. Have the agent implement each phase
1. Review the outcome

### 1. Create a note with the "Implementation plan" template

Create a new note, and press <kbd>Command+T</kbd> / <kbd>Ctrl+T</kbd> while it's still empty to open the template picker.
Pick [Implementation plan](inkdrop://note/template:implementation-plan) from the **Planning** category.

- Write the requirements roughly. A few bullet points are enough.
- Link related notes, such as a bug report or a codebase exploration report.
- Tell your agent to fill it out via MCP:

```text
> fill out [Support applying a custom theme via the plugin registry](inkdrop://note/xxxxxx)
```

The agent reads the note together with its template, explores your codebase, and writes the plan back into the note: decisions, implementation phases, and a status section.

> [!TIP]
> Drag notes from the note list into your terminal or text editor to paste them as Markdown links like `[title](inkdrop://note/…)`.
> Drag a notebook out of the sidebar to paste its name and ID, so you can tell your agent where to create notes.
>
> <video src="https://site-cdn.inkdrop.app/release-notes/v6.2.0-drag_notes_out_of_the_app.mp4" controls muted playsinline></video>

### 2. Have the agent ask you questions for the decisions

The plan often includes decisions that only you can make.
Tell your agent to ask you about them:

![Asking the agent to ask questions for the decisions](https://site-cdn.inkdrop.app/tutorial/agentic-coding_ask-questions-prompt.png)

It suggests options for each question, and updates the **Decisions Needed** section with your answers.
Settled decisions are checked off with the reason and the rejected options, so you can look back at why the plan looks the way it does:

![Decisions Needed section](https://site-cdn.inkdrop.app/tutorial/agentic-coding_decisions-needed.png)

### 3. Review the phases

Next, read the **Implementation Phases** section. Check:

- Which files will be updated or created
- Whether any points are missing

![Implementation Phases section](https://site-cdn.inkdrop.app/tutorial/agentic-coding_implementation-phases.png)

If something looks off, edit the note directly or tell the agent to fix the plan.
Fixing a plan is much cheaper than fixing code.

### 4. Have the agent implement each phase

If you are comfortable with the plan, have the agent implement all the phases.
Let it run a reviewer agent (like `/code-review`) after each phase and fix bugs, or change the plan if necessary:

![Asking the agent to implement the phases](https://site-cdn.inkdrop.app/tutorial/agentic-coding_implement-phases-prompt.png)

The agent updates the **Status** section after finishing each phase, so you can watch the progress right here in Inkdrop:

![Status section](https://site-cdn.inkdrop.app/tutorial/agentic-coding_status.png)

### 5. Review the outcome

When the agent is done, it fills the **Outcome** section. Check:

- Did it finish all the phases?
- Were there any blockers or deviations from the plan?
- Is anything left for you for the next loop?

Then adjust the code manually if necessary.
The note stays as a record of what was built and why, which is handy when you come back to the code months later.

## Tip: Start from a codebase exploration

On an unfamiliar codebase, explore it before planning:

1. Create a note from the [Codebase exploration](inkdrop://note/template:codebase-exploration) template, and have the agent fill it out.
1. Create a note from the [Implementation plan](inkdrop://note/template:implementation-plan) template, and link the exploration note in the requirements.
1. Follow the workflow above.

The exploration note gives the agent the context it needs, and you can reuse it for the next task on the same codebase.

## Learn more

- [Note-driven agentic coding](https://docs.inkdrop.app/start-guide/note-driven-agentic-coding) in the Inkdrop documentation
- [Note templates](https://docs.inkdrop.app/reference/note-templates)
