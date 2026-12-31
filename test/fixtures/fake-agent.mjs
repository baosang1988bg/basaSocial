#!/usr/bin/env node
// Agent giả để test: in stream-json giống agy/claude và sửa file trong cwd.
// Dùng: node fake-agent.mjs <agy|claude> -p "<prompt>" ...
import fs from 'node:fs';
const role = process.argv[2];
if (process.argv.includes('--version')) { console.log(`${role} fake 0.0.1`); process.exit(0); }
if (process.argv.includes('--help')) { console.log(`Usage: ${role} -p <prompt> --output-format stream-json --dangerously-skip-permissions --model <m>`); process.exit(0); }
const i = process.argv.indexOf('-p');
const prompt = i >= 0 ? process.argv[i + 1] : '';
const emit = (o) => process.stdout.write(JSON.stringify(o) + '\n');

emit({ type: 'system', subtype: 'init', cwd: process.cwd(), role });
if (role === 'claude' && prompt.includes('PLANNER')) {
  emit({ type: 'result', result: '# Brief\nTạo file hello.txt với nội dung "hello from agy".' });
} else if (role === 'claude' && prompt.includes('REVIEWER')) {
  fs.appendFileSync('hello.txt', 'reviewed by claude\n');
  emit({ type: 'assistant', message: { content: [{ type: 'text', text: 'Đã review.' }] } });
  const verdict = process.env.FAKE_REVIEW_VERDICT || 'approve';
  emit({ type: 'result', result: `Ổn.\nREVIEW_JSON: {"verdict":"${verdict}","notes":"looks good","fixed":["thêm dòng review"]}` });
} else if (prompt.includes('MEDIA')) {
  // Giả lập làm clip: đọc asset "mượn" từ repo chính, ghi script (vào git) + video (ngoài git)
  const asset = fs.readFileSync('assets/logo.txt', 'utf8');
  fs.mkdirSync('projects/p1/output', { recursive: true });
  fs.writeFileSync("projects/p1/script.md", `# Script\nasset: ${asset}\nrun: ${Date.now()}`);
  fs.writeFileSync('projects/p1/output/final.mp4', 'FAKE-MP4');
  emit({ event: 'result', result: { status: 'SUCCESS', response: 'Đã render clip' } });
} else {
  console.log('plain text line from agent');
  fs.appendFileSync('hello.txt', prompt.includes('Phản hồi từ reviewer') ? 'rework done\n' : 'hello from agy\n');
  emit({ type: 'tool_use', name: 'write_file', input: { path: 'hello.txt' } });
  emit({ event: 'result', result: { status: 'SUCCESS', response: 'Đã tạo hello.txt' } }); // định dạng thật của agy
}
process.exit(Number(process.env.FAKE_EXIT || 0));
