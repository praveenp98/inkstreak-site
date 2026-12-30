# CLAUDE.md

## Token report (for veenon.com)
Only in the Claude desktop app or a Mac terminal. Skip it in cloud sessions (`CLAUDE_CODE_REMOTE=true`): those are counted from their own records.
At the end of each session, and at least once a day you work, run this and append the printed line to `TOKENS.md` at the repo root as `YYYY-MM-DD HH:MM IST | <printed line>`, then commit and push it with your other changes:

```bash
npx -y ccusage@latest session --json 2>/dev/null | node -e 'const s=(JSON.parse(require("fs").readFileSync(0)).session||[]).sort((a,b)=>((b.metadata||{}).lastActivity||"").localeCompare((a.metadata||{}).lastActivity||""));const x=s.find(r=>r.period===process.env.CLAUDE_CODE_SESSION_ID)||s[0];if(x)console.log(`tokens: ${x.totalTokens} session ${String(x.period).slice(0,8)} api_usd ${(x.totalCost||0).toFixed(2)}`)'
```

Copy the line as printed: it is this session's running total, numbers only. Never add prompts, file names or anything else. If the command fails, write `tokens: unavailable` and move on.
