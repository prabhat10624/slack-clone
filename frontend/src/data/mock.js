// Mock data for Slack clone

export const currentUser = {
  id: 'u1',
  name: 'Sarah Chen',
  displayName: 'Sarah Chen',
  avatar: 'https://i.pravatar.cc/150?img=47',
  status: '🎯 Focusing',
  online: true,
  title: 'Senior Software Engineer'
};

export const workspace = {
  id: 'w1',
  name: 'Acme Corp',
  icon: 'A',
  plan: 'Business+'
};

export const users = [
  { id: 'u1', name: 'Sarah Chen', avatar: 'https://i.pravatar.cc/150?img=47', online: true, status: '🎯 Focusing', title: 'Senior Software Engineer' },
  { id: 'u2', name: 'Alex Rivera', avatar: 'https://i.pravatar.cc/150?img=12', online: true, status: '📊 In a meeting', title: 'Product Manager' },
  { id: 'u3', name: 'Jordan Lee', avatar: 'https://i.pravatar.cc/150?img=32', online: false, status: '', title: 'UX Designer' },
  { id: 'u4', name: 'Morgan Taylor', avatar: 'https://i.pravatar.cc/150?img=52', online: true, status: '🏠 Working remotely', title: 'DevOps Engineer' },
  { id: 'u5', name: 'Casey Kim', avatar: 'https://i.pravatar.cc/150?img=44', online: false, status: '🌴 On vacation', title: 'Data Scientist' },
  { id: 'u6', name: 'Riley Johnson', avatar: 'https://i.pravatar.cc/150?img=68', online: true, status: '', title: 'Frontend Developer' },
  { id: 'u7', name: 'Slackbot', avatar: 'https://a.slack-edge.com/80588/marketing/img/avatars/slackbot/avatar-slackbot.png', online: true, status: '', title: 'Bot', isBot: true },
  { id: 'u8', name: 'Jamie Park', avatar: 'https://i.pravatar.cc/150?img=25', online: true, status: '💻 Coding', title: 'Backend Developer' },
  { id: 'u9', name: 'Taylor Swift', avatar: 'https://i.pravatar.cc/150?img=39', online: false, status: '', title: 'QA Engineer' },
  { id: 'u10', name: 'Drew Anderson', avatar: 'https://i.pravatar.cc/150?img=15', online: true, status: '☕ Coffee break', title: 'Engineering Manager' },
];

export const channels = [
  { id: 'c1', name: 'general', description: 'Company-wide announcements and work-based matters', isPrivate: false, unread: 3, members: 156, topic: 'Company-wide announcements and work-based matters', starred: true },
  { id: 'c2', name: 'random', description: 'Non-work banter and water cooler conversation', isPrivate: false, unread: 0, members: 142, topic: 'Non-work banter and water cooler conversation', starred: true },
  { id: 'c3', name: 'engineering', description: 'Engineering team discussions', isPrivate: false, unread: 7, members: 34, topic: 'Engineering discussions, code reviews, and technical decisions' },
  { id: 'c4', name: 'design', description: 'Design team collaboration', isPrivate: false, unread: 0, members: 18, topic: 'Design reviews and creative discussions' },
  { id: 'c5', name: 'product-launches', description: 'Product launch coordination', isPrivate: false, unread: 2, members: 45, topic: 'Coordinate product launches and releases' },
  { id: 'c6', name: 'team-leads', description: 'Team leads private channel', isPrivate: true, unread: 1, members: 8, topic: 'Leadership discussions' },
  { id: 'c7', name: 'dev-ops', description: 'DevOps and infrastructure', isPrivate: false, unread: 0, members: 12, topic: 'Infrastructure, deployments, and monitoring' },
  { id: 'c8', name: 'social-events', description: 'Plan social events', isPrivate: false, unread: 0, members: 89, topic: 'Plan and coordinate team social events 🎉' },
  { id: 'c9', name: 'code-reviews', description: 'Code review requests', isPrivate: false, unread: 4, members: 28, topic: 'Post your PRs for review here' },
  { id: 'c10', name: 'incidents', description: 'Incident response', isPrivate: true, unread: 0, members: 15, topic: '🚨 Active incident tracking and response' },
];

export const directMessages = [
  { id: 'dm1', userId: 'u2', unread: 2 },
  { id: 'dm2', userId: 'u4', unread: 0 },
  { id: 'dm3', userId: 'u6', unread: 1 },
  { id: 'dm4', userId: 'u7', unread: 0 },
  { id: 'dm5', userId: 'u8', unread: 0 },
  { id: 'dm6', userId: 'u3', unread: 0 },
  { id: 'dm7', userId: 'u10', unread: 3 },
];

const today = new Date();
const yesterday = new Date(today);
yesterday.setDate(yesterday.getDate() - 1);

const formatTime = (date, hours, minutes) => {
  const d = new Date(date);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
};

export const messages = {
  c1: [
    {
      id: 'm1', channelId: 'c1', userId: 'u10', text: 'Good morning team! 👋 Just a reminder that our quarterly all-hands is this Friday at 2pm PST. Please make sure to join the Zoom link that was shared via email.',
      timestamp: formatTime(yesterday, 9, 0), reactions: [{ emoji: '👍', users: ['u2', 'u4', 'u6'] }, { emoji: '✅', users: ['u1', 'u3'] }], threadCount: 5, threadUsers: ['u2', 'u4', 'u1']
    },
    {
      id: 'm2', channelId: 'c1', userId: 'u2', text: 'Thanks for the reminder Drew! Will the deck be shared beforehand?',
      timestamp: formatTime(yesterday, 9, 15), reactions: [], threadCount: 0, threadUsers: []
    },
    {
      id: 'm3', channelId: 'c1', userId: 'u10', text: "Yes! I'll share the presentation deck by Thursday EOD so everyone can review it.",
      timestamp: formatTime(yesterday, 9, 22), reactions: [{ emoji: '🙏', users: ['u2'] }], threadCount: 0, threadUsers: []
    },
    {
      id: 'm4', channelId: 'c1', userId: 'u4', text: "Hey everyone, we're doing some maintenance on the staging servers tonight between 10pm-12am PST. No action needed, just a heads up.",
      timestamp: formatTime(yesterday, 14, 30), reactions: [{ emoji: '👀', users: ['u1', 'u8'] }], threadCount: 2, threadUsers: ['u1', 'u8']
    },
    {
      id: 'm5', channelId: 'c1', userId: 'u7', text: 'Reminder: Please update your Slack profile with your current time zone and working hours. This helps everyone schedule meetings more effectively!',
      timestamp: formatTime(today, 8, 0), reactions: [], threadCount: 0, threadUsers: []
    },
    {
      id: 'm6', channelId: 'c1', userId: 'u6', text: "Just pushed the new landing page to staging! Check it out and let me know if you spot any issues: https://staging.acme.com/new-landing",
      timestamp: formatTime(today, 10, 45), reactions: [{ emoji: '🚀', users: ['u1', 'u2', 'u4', 'u8'] }, { emoji: '🔥', users: ['u3'] }], threadCount: 8, threadUsers: ['u1', 'u3', 'u2']
    },
    {
      id: 'm7', channelId: 'c1', userId: 'u1', text: "Looks amazing Riley! The hero section animation is really smooth. One small thing - the CTA button color might need a bit more contrast on mobile.",
      timestamp: formatTime(today, 11, 2), reactions: [{ emoji: '💯', users: ['u6'] }], threadCount: 0, threadUsers: []
    },
    {
      id: 'm8', channelId: 'c1', userId: 'u8', text: "Quick update: The new API endpoints for user preferences are now live in production. Documentation has been updated in Confluence. Let me know if you run into any issues!",
      timestamp: formatTime(today, 11, 30), reactions: [{ emoji: '🎉', users: ['u1', 'u2', 'u4'] }], threadCount: 3, threadUsers: ['u1', 'u10']
    },
  ],
  c3: [
    {
      id: 'm20', channelId: 'c3', userId: 'u1', text: "I've been looking into migrating our build system to Turbopack. Initial benchmarks show a 40% improvement in build times. Here's the comparison:",
      timestamp: formatTime(yesterday, 10, 0), reactions: [{ emoji: '🤯', users: ['u6', 'u8'] }], threadCount: 12, threadUsers: ['u6', 'u8', 'u4']
    },
    {
      id: 'm21', channelId: 'c3', userId: 'u8', text: 'That sounds promising! Did you test it with our monorepo setup? I remember we had some issues with custom webpack plugins.',
      timestamp: formatTime(yesterday, 10, 15), reactions: [], threadCount: 0, threadUsers: []
    },
    {
      id: 'm22', channelId: 'c3', userId: 'u1', text: "Yes, I tested with the full monorepo. Most plugins have Turbopack equivalents now. The only one that needed work was our custom SVG loader, but I found a workaround.",
      timestamp: formatTime(yesterday, 10, 30), reactions: [{ emoji: '👍', users: ['u8', 'u4'] }], threadCount: 0, threadUsers: []
    },
    {
      id: 'm23', channelId: 'c3', userId: 'u4', text: "@channel Reminder: We're adopting the new branching strategy starting next sprint. Please review the RFC document: https://wiki.acme.com/rfc/branching-v2",
      timestamp: formatTime(yesterday, 15, 0), reactions: [{ emoji: '📖', users: ['u1', 'u6', 'u8'] }], threadCount: 6, threadUsers: ['u1', 'u6']
    },
    {
      id: 'm24', channelId: 'c3', userId: 'u6', text: '```javascript\nconst optimizeBundle = async (config) => {\n  const result = await bundler.run({\n    ...config,\n    splitChunks: true,\n    treeshake: true,\n  });\n  return result.stats;\n};\n```\nHey team, found this pattern really helps with our bundle size. Reduced main chunk by 23%!',
      timestamp: formatTime(today, 9, 0), reactions: [{ emoji: '🔥', users: ['u1', 'u8'] }, { emoji: '💡', users: ['u4'] }], threadCount: 4, threadUsers: ['u1', 'u8']
    },
    {
      id: 'm25', channelId: 'c3', userId: 'u10', text: "Sprint retrospective notes are up. Key takeaways:\n• Velocity improved 15% from last sprint\n• Need to reduce PR review turnaround time\n• Great job on zero critical bugs in production! 🎯",
      timestamp: formatTime(today, 11, 0), reactions: [{ emoji: '🎉', users: ['u1', 'u6', 'u8', 'u4'] }], threadCount: 0, threadUsers: []
    },
  ],
  c2: [
    {
      id: 'm30', channelId: 'c2', userId: 'u3', text: "Has anyone tried the new coffee shop that opened on 5th? I heard they have amazing cold brew ☕",
      timestamp: formatTime(yesterday, 12, 0), reactions: [{ emoji: '☕', users: ['u1', 'u2', 'u5'] }], threadCount: 7, threadUsers: ['u1', 'u5', 'u2']
    },
    {
      id: 'm31', channelId: 'c2', userId: 'u5', text: "Yes! Their oat milk latte is incredible. Highly recommend.",
      timestamp: formatTime(yesterday, 12, 15), reactions: [{ emoji: '❤️', users: ['u3'] }], threadCount: 0, threadUsers: []
    },
    {
      id: 'm32', channelId: 'c2', userId: 'u2', text: 'Anyone up for virtual game night this Friday? Thinking Among Us or Jackbox! 🎮',
      timestamp: formatTime(today, 9, 30), reactions: [{ emoji: '🎮', users: ['u1', 'u3', 'u6', 'u8'] }, { emoji: '🙋', users: ['u4', 'u5'] }], threadCount: 11, threadUsers: ['u1', 'u3', 'u6']
    },
  ],
};

// Thread messages for specific messages
export const threadMessages = {
  m1: [
    { id: 'tm1', userId: 'u2', text: 'Will there be time for Q&A at the end?', timestamp: formatTime(yesterday, 9, 20) },
    { id: 'tm2', userId: 'u10', text: 'Yes, we have 15 minutes reserved for Q&A!', timestamp: formatTime(yesterday, 9, 25) },
    { id: 'tm3', userId: 'u4', text: 'Can we submit questions in advance?', timestamp: formatTime(yesterday, 9, 30) },
    { id: 'tm4', userId: 'u10', text: 'Great idea! I\'ll create a form and share it.', timestamp: formatTime(yesterday, 9, 35) },
    { id: 'tm5', userId: 'u1', text: 'Looking forward to it! 🙌', timestamp: formatTime(yesterday, 10, 0) },
  ],
  m6: [
    { id: 'tm10', userId: 'u3', text: 'The typography choices are spot on! Really clean.', timestamp: formatTime(today, 10, 50) },
    { id: 'tm11', userId: 'u1', text: 'Agreed! Though I\'d bump up the body font size just a hair on mobile.', timestamp: formatTime(today, 10, 55) },
    { id: 'tm12', userId: 'u2', text: 'Product team loves it. Great work @Riley!', timestamp: formatTime(today, 11, 0) },
    { id: 'tm13', userId: 'u6', text: 'Thanks everyone! Will address the mobile feedback today.', timestamp: formatTime(today, 11, 5) },
  ],
  m8: [
    { id: 'tm20', userId: 'u1', text: 'Nice! Are there any breaking changes from the previous version?', timestamp: formatTime(today, 11, 35) },
    { id: 'tm21', userId: 'u8', text: 'Nope, fully backward compatible. Just added new fields.', timestamp: formatTime(today, 11, 40) },
    { id: 'tm22', userId: 'u10', text: 'Excellent work Jamie! This will unblock the settings redesign.', timestamp: formatTime(today, 11, 45) },
  ],
};

// DM messages
export const dmMessages = {
  dm1: [
    { id: 'dm_m1', userId: 'u2', text: 'Hey Sarah, do you have time for a quick sync about the roadmap?', timestamp: formatTime(today, 9, 0), reactions: [] },
    { id: 'dm_m2', userId: 'u1', text: 'Sure! How about 2pm today?', timestamp: formatTime(today, 9, 5), reactions: [] },
    { id: 'dm_m3', userId: 'u2', text: 'Perfect, I\'ll send a calendar invite 👍', timestamp: formatTime(today, 9, 7), reactions: [{ emoji: '👍', users: ['u1'] }] },
  ],
  dm7: [
    { id: 'dm_m10', userId: 'u10', text: 'Great job on the Turbopack research! Can you present your findings at the next eng sync?', timestamp: formatTime(today, 10, 0), reactions: [] },
    { id: 'dm_m11', userId: 'u1', text: 'Absolutely! I\'ll prepare some slides with the benchmark data.', timestamp: formatTime(today, 10, 5), reactions: [] },
    { id: 'dm_m12', userId: 'u10', text: 'Awesome. Also wanted to chat about your career growth - let\'s schedule a 1:1 soon.', timestamp: formatTime(today, 10, 10), reactions: [{ emoji: '🙏', users: ['u1'] }] },
  ],
};

export const getUserById = (userId) => users.find(u => u.id === userId);

export const getChannelById = (channelId) => channels.find(c => c.id === channelId);

export const getDMUser = (dmId) => {
  const dm = directMessages.find(d => d.id === dmId);
  if (!dm) return null;
  return getUserById(dm.userId);
};
