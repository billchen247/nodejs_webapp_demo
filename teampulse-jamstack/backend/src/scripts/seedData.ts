import bcrypt from 'bcryptjs';
import { bcryptRounds } from '../services/authService.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { Task, type TaskStatus } from '../models/Task.js';
import { Team } from '../models/Team.js';
import { User } from '../models/User.js';

export const DEMO_PASSWORD = 'Password123!';
const DEMO_USERS = [
  { name: 'Alice', email: 'alice@demo.com' },
  { name: 'Bob', email: 'bob@demo.com' },
  { name: 'Carol', email: 'carol@demo.com' },
];

/** Idempotent: upserts by natural keys and only seeds messages into an empty conversation. */
export async function seedDatabase() {
  if (process.env['NODE_ENV'] === 'production') {
    throw new Error('Refusing to seed demo data when NODE_ENV=production');
  }
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, bcryptRounds());
  const users = [];
  for (const u of DEMO_USERS) {
    users.push(
      await User.findOneAndUpdate(
        { email: u.email },
        { $set: { name: u.name }, $setOnInsert: { email: u.email, passwordHash } },
        { upsert: true, returnDocument: 'after' },
      ),
    );
  }
  const [alice, bob, carol] = users as [(typeof users)[number], (typeof users)[number], (typeof users)[number]];
  if (!alice || !bob || !carol) throw new Error('Seeding users failed');
  const ids = users.map((u) => u!._id);

  const team = await Team.findOneAndUpdate(
    { name: 'TeamPulse Core' },
    { $set: { members: ids }, $setOnInsert: { description: 'The demo product team', name: 'TeamPulse Core' } },
    { upsert: true, returnDocument: 'after' },
  );
  const conversation = await Conversation.findOneAndUpdate(
    { type: 'team', team: team._id },
    { $set: { participants: ids }, $setOnInsert: { type: 'team', team: team._id } },
    { upsert: true, returnDocument: 'after' },
  );

  const tasks: { title: string; description: string; status: TaskStatus; creator: typeof alice; assignee: typeof alice }[] = [
    { title: 'Design landing page', description: 'Sketch the hero section and pricing table.', status: 'In Progress', creator: alice, assignee: bob },
    { title: 'Set up CI pipeline', description: 'Run lint, unit tests and build on every push.', status: 'To Do', creator: bob, assignee: carol },
    { title: 'Write onboarding guide', description: 'Cover local setup and the demo credentials.', status: 'To Do', creator: carol, assignee: alice },
    { title: 'Fix login redirect bug', description: 'Users land on a blank page after a token refresh.', status: 'Done', creator: alice, assignee: alice },
  ];
  for (const t of tasks) {
    await Task.updateOne(
      { team: team._id, title: t.title },
      { $setOnInsert: { ...t, creator: t.creator._id, assignee: t.assignee._id, team: team._id } },
      { upsert: true },
    );
  }

  if ((await Message.countDocuments({ conversation: conversation._id })) === 0) {
    const base = Date.now() - 60 * 60 * 1000;
    const lines: [typeof alice, string][] = [
      [alice, 'Welcome to TeamPulse, everyone!'],
      [bob, 'Thanks Alice. I picked up the landing page task.'],
      [carol, 'I will start on the CI pipeline this afternoon.'],
      [alice, 'Great. Ping me here if you need anything.'],
    ];
    for (const [i, [sender, content]] of lines.entries()) {
      await Message.create({ conversation: conversation._id, sender: sender._id, content, createdAt: new Date(base + i * 60000) });
    }
  }
  return { users: users.length, team: String(team._id), conversation: String(conversation._id) };
}
