const test = require('node:test');
const assert = require('node:assert/strict');
const db = require('../db');

test('parseIcs reads multi-day spans from DTEND', () => {
  const { parseIcs } = require('../ics-import');
  const ics = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT', 'UID:allday@t', 'SUMMARY:States in Hershey',
    'DTSTART;VALUE=DATE:20270412', 'DTEND;VALUE=DATE:20270415', 'END:VEVENT',
    // All-day DTEND is exclusive: Apr 12-15 exclusive = through Apr 14.
    'BEGIN:VEVENT', 'UID:single@t', 'SUMMARY:One day',
    'DTSTART;VALUE=DATE:20270501', 'DTEND;VALUE=DATE:20270502', 'END:VEVENT',
    // Exclusive DTEND one day later = a single-day event, no end_date.
    'BEGIN:VEVENT', 'UID:timed@t', 'SUMMARY:Overnight lock-in',
    'DTSTART:20270520T180000Z', 'DTEND:20270521T090000Z', 'END:VEVENT',
    // Timed DTEND is the real end moment; its date is used as-is.
    'END:VCALENDAR',
  ].join('\r\n');
  const events = parseIcs(ics);
  const byUid = Object.fromEntries(events.map(e => [e.uid, e]));
  assert.equal(byUid['allday@t'].date, '2027-04-12');
  assert.equal(byUid['allday@t'].end_date, '2027-04-14', 'exclusive all-day DTEND loses a day');
  assert.equal(byUid['single@t'].end_date, null, 'single all-day event has no span');
  assert.equal(byUid['timed@t'].date, '2027-05-20');
  assert.equal(byUid['timed@t'].end_date, '2027-05-21', 'timed DTEND date kept as-is');
});

test('parseIcs keeps the LOCATION of a Google Calendar event', () => {
  const { parseIcs } = require('../ics-import');
  const ics = [
    'BEGIN:VCALENDAR',
    'BEGIN:VEVENT', 'UID:loc@t', 'SUMMARY:Chapter meeting', 'LOCATION:LGI B229\\, State High',
    'DTSTART:20261001T080000', 'END:VEVENT',
    'BEGIN:VEVENT', 'UID:noloc@t', 'SUMMARY:No room yet', 'DTSTART;VALUE=DATE:20261002', 'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const byUid = Object.fromEntries(parseIcs(ics).map(e => [e.uid, e]));
  assert.equal(byUid['loc@t'].location, 'LGI B229, State High');
  assert.equal(byUid['loc@t'].time, '08:00');
  assert.equal(byUid['noloc@t'].location, null);
});

// ----- public hub helpers -----

test('countdowns show enabled, upcoming events once their start date arrives', () => {
  const events = [
    { id: 1, name: 'Regionals', date: '2026-11-14', time: '08:30', countdown_enabled: 1 },
    { id: 2, name: 'No countdown', date: '2026-11-20', countdown_enabled: 0 },
    { id: 3, name: 'Already over', date: '2026-09-01', countdown_enabled: 1 },
    { id: 4, name: 'Starts later', date: '2027-03-01', countdown_enabled: 1, countdown_start: '2027-01-01' },
    { id: 5, name: 'States', date: '2026-10-30', countdown_enabled: 1, countdown_time: '07:00', time: '09:00', location: 'Hershey' },
  ];
  const list = db.activeCountdowns(events, '2026-09-23');
  assert.deepEqual(list.map(c => c.id), [5, 1], 'only active ones, soonest first');
  assert.equal(list[0].time, '07:00', 'the countdown time wins over the start time');
  assert.equal(list[1].time, '08:30', 'falls back to the event start time');
  assert.equal(list[0].location, 'Hershey');
});

test('an event is still counted down on its own day', () => {
  const list = db.activeCountdowns([{ id: 1, name: 'Today', date: '2026-09-23', countdown_enabled: 1 }], '2026-09-23');
  assert.equal(list.length, 1);
});

test('the competitive-event list falls back to the standard list', () => {
  assert.deepEqual(db.competitiveEvents({}), [...db.DEFAULT_COMPETITIVE_EVENTS]);
  assert.deepEqual(db.competitiveEvents({ competitive_events: '' }), [...db.DEFAULT_COMPETITIVE_EVENTS]);
  assert.deepEqual(db.competitiveEvents({ competitive_events: 'not json' }), [...db.DEFAULT_COMPETITIVE_EVENTS]);
  assert.deepEqual(db.competitiveEvents({ competitive_events: '[]' }), [...db.DEFAULT_COMPETITIVE_EVENTS]);
  assert.deepEqual(db.competitiveEvents({ competitive_events: JSON.stringify([' Website Design ', '', 'Personal Finance']) }), ['Website Design', 'Personal Finance']);
});

test('the public config carries display settings only', () => {
  const cfg = db.publicConfig({
    chapter_name: 'State High FBLA', starting_balance: '3320.97', officer_login_strict: '1',
    google_calendar_ical_url: 'https://calendar.google.com/secret.ics', password_reset_email_enabled: '1',
    home_card_title: 'Hi',
  });
  assert.equal(cfg.chapter_name, 'State High FBLA');
  assert.equal(cfg.home_card_title, 'Hi');
  assert.ok(!('competitive_events' in cfg), 'the hub no longer needs the event list');
  for (const privateKey of ['starting_balance', 'officer_login_strict', 'google_calendar_ical_url', 'password_reset_email_enabled']) {
    assert.ok(!(privateKey in cfg), `${privateKey} must not reach the public hub`);
  }
});

test('emailed reset codes are off unless explicitly switched on', () => {
  assert.equal(db.passwordResetEmailEnabled({}), false);
  assert.equal(db.passwordResetEmailEnabled({ password_reset_email_enabled: '0' }), false);
  assert.equal(db.passwordResetEmailEnabled({ password_reset_email_enabled: '1' }), true);
});

test('no student collections are backed up', () => {
  for (const name of ['members', 'event_attendees', 'point_ledger', 'attendance_records', 'form_responses', 'notifications', 'messages', 'forum_posts', 'buddy_members']) {
    assert.ok(!db.BACKUP_COLLECTIONS.includes(name), `${name} should not exist in V2`);
  }
  assert.ok(db.BACKUP_COLLECTIONS.includes('google_forms'));
});

test('parseIcs converts Google\'s UTC times to the calendar\'s time zone', () => {
  const { parseIcs } = require('../ics-import');
  const ics = [
    'BEGIN:VCALENDAR', 'X-WR-TIMEZONE:America/New_York',
    // 12:00 UTC in October = 8:00 AM Eastern (daylight time).
    'BEGIN:VEVENT', 'UID:fall@t', 'SUMMARY:FBLA Meeting', 'DTSTART:20261022T120000Z', 'DTEND:20261022T123000Z', 'END:VEVENT',
    // 13:00 UTC in December = 8:00 AM Eastern (standard time).
    'BEGIN:VEVENT', 'UID:winter@t', 'SUMMARY:FBLA Meeting', 'DTSTART:20261210T130000Z', 'END:VEVENT',
    // 01:30 UTC on Oct 7 is still Oct 6 in New York.
    'BEGIN:VEVENT', 'UID:late@t', 'SUMMARY:Evening prep', 'DTSTART:20261007T013000Z', 'END:VEVENT',
    // A TZID time is already local, so it is read as written.
    'BEGIN:VEVENT', 'UID:tzid@t', 'SUMMARY:Local', 'DTSTART;TZID=America/New_York:20261015T154500', 'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
  const byUid = Object.fromEntries(parseIcs(ics).map(e => [e.uid, e]));
  assert.deepEqual([byUid['fall@t'].date, byUid['fall@t'].time], ['2026-10-22', '08:00']);
  assert.deepEqual([byUid['winter@t'].date, byUid['winter@t'].time], ['2026-12-10', '08:00']);
  assert.deepEqual([byUid['late@t'].date, byUid['late@t'].time], ['2026-10-06', '21:30']);
  assert.deepEqual([byUid['tzid@t'].date, byUid['tzid@t'].time], ['2026-10-15', '15:45']);
});

test('the home card queue keeps only valid calendar refs, in order', () => {
  assert.deepEqual(db.homeCardQueue(['custom:29', 'pay1:3', 'custom:29', 'bogus', 'event:x', ' event:4 ']), ['custom:29', 'pay1:3', 'event:4']);
  assert.deepEqual(db.homeCardQueue('["custom:1","custom:2"]'), ['custom:1', 'custom:2']);
  assert.deepEqual(db.homeCardQueue('not json'), []);
  assert.deepEqual(db.homeCardQueue(undefined), []);
  assert.deepEqual(db.publicConfig({ home_card_queue: '["custom:7"]' }).home_card_queue, ['custom:7']);
});

test('homePage: defaults, blanks, and unsafe links', () => {
  const d = db.homePage();
  assert.equal(d.hero.buttons[0].link, 'prep');
  assert.deepEqual(d.boxes.map(b => b.title), ['Your Event', 'Your Buddy Group', 'Study & Prep']);
  assert.ok(d.instagram.startsWith('https://'));
  // A saved blank title stays blank (the site hides that box).
  const saved = db.homePage({ boxes: [{ title: '', link: 'prep' }, { title: 'X', link: 'calendar' }] });
  assert.equal(saved.boxes[0].title, '');
  assert.equal(saved.boxes[1].title, 'X');
  // javascript: and unknown photos are dropped, not stored.
  const bad = db.homePage({ hero: { photo: 'builtin:nope', buttons: [{ label: 'Go', link: 'javascript:alert(1)' }] }, instagram: 'javascript:x' });
  assert.notEqual(bad.hero.buttons[0].link, 'javascript:alert(1)');
  assert.notEqual(bad.hero.photo, 'builtin:nope');
  assert.equal(bad.instagram, '');
  // Long text is cut to the limit; JSON strings parse.
  assert.equal(db.homePage({ hero: { title: 'a'.repeat(500) } }).hero.title.length, 80);
  assert.equal(db.homePage(JSON.stringify({ footer: 'Hi' })).footer, 'Hi');
});

test('pointsPage: top 10, whole-number points, safe links', () => {
  const d = db.pointsPage();
  assert.deepEqual(d.leaderboard, []);
  assert.ok(d.form_url.startsWith('https://docs.google.com/forms/'));
  assert.ok(d.pdf_url.startsWith('https://drive.google.com/'));
  const p = db.pointsPage({
    leaderboard: [{ name: ' Ava  Chen ', points: '1,250' }, { name: '', points: 9 }, { name: 'Ben', points: 'lots' }, { name: 'Cy', points: 7.6 }, { name: 'Dee', points: 1 }],
    form_url: 'javascript:alert(1)', pdf_url: '', updated_at: 'yesterday',
  });
  // Blank names drop out; bad numbers become blank.
  assert.deepEqual(p.leaderboard, [{ name: 'Ava Chen', points: 1250 }, { name: 'Ben', points: null }, { name: 'Cy', points: 8 }, { name: 'Dee', points: 1 }]);
  // Cut to ten after the blank names drop out.
  const many = Array.from({ length: 14 }, (_, i) => ({ name: i % 2 ? `M${i}` : '', points: i }));
  many.push(...Array.from({ length: 10 }, (_, i) => ({ name: `N${i}`, points: i })));
  const ten = db.pointsPage({ leaderboard: many }).leaderboard;
  assert.equal(ten.length, 10);
  assert.deepEqual(ten.slice(0, 8).map(r => r.name), ['M1', 'M3', 'M5', 'M7', 'M9', 'M11', 'M13', 'N0']);
  assert.equal(p.form_url, '');
  assert.equal(p.pdf_url, '');
  assert.equal(p.updated_at, '');
  assert.equal(db.pointsPage({ leaderboard: [{ name: 'Z', points: 5e9 }] }).leaderboard[0].points, 1000000);
});

test('practiceSites: defaults, edits, blanks hide, bad links dropped', () => {
  const d = db.practiceSites(undefined);
  assert.equal(d.klutch_code, 'FXZHSG');
  assert.equal(d.chapterprep_url, 'https://chapterprep.com/join/4DB1895A');
  const e = db.practiceSites(JSON.stringify({ klutch_code: ' AB 12 ', klutch_url: '', chapterprep_url: 'https://chapterprep.com/join/NEW1', chapterprep_note: '  Hi  there ' }));
  assert.equal(e.klutch_code, 'AB12');
  assert.equal(e.klutch_url, '');
  assert.equal(e.chapterprep_url, 'https://chapterprep.com/join/NEW1');
  assert.equal(e.chapterprep_note, 'Hi there');
  assert.equal(db.practiceSites({ chapterprep_url: 'javascript:alert(1)' }).chapterprep_url, '');
  assert.equal(db.practiceSites('not json').klutch_code, 'FXZHSG');
  assert.equal(d.connect_url, 'https://connect.fbla.org/');
  // A setting saved before FBLA Connect existed still shows the default box.
  assert.equal(db.practiceSites({ klutch_code: 'X' }).connect_url, 'https://connect.fbla.org/');
  assert.equal(db.practiceSites({ connect_url: '' }).connect_url, '');
  assert.equal(db.practiceSites({ connect_url: 'javascript:alert(1)' }).connect_url, '');
  assert.deepEqual(db.publicConfig({}).practice_sites, d);
});

test('servicePage: defaults from the service calendar, saved lists replace them, bad input is cleaned', () => {
  const d = db.servicePage(undefined);
  assert.equal(d.dates.length, 7);
  assert.equal(d.orgs.length, 24);
  assert.deepEqual(Object.keys(d.groups), ['all', 'check', 'adult']);
  assert.ok(d.dates.every((x, i, a) => !i || a[i - 1].date <= x.date), 'dates in order');
  assert.ok(d.orgs.every(o => !o.url || /^https:\/\//.test(o.url)));
  const s = db.servicePage(JSON.stringify({
    intro: '  Hi  there ',
    groups: { all: { title: '', note: 'n' }, adult: { title: 'Adults' } },
    dates: [
      { date: '2026-02-30', title: 'not a real day' },
      { date: '2026-12-20', title: 'Later', url: 'javascript:alert(1)' },
      { date: '2026-12-01', end_date: '2026-11-01', title: 'Earlier', url: 'https://ok.org/x' },
      { date: '2026-12-02', title: '' },
    ],
    orgs: [{ name: 'A', group: 'nope', contact: 'a@b.org' }, { name: '', text: 'no name' }],
  }));
  assert.equal(s.intro, 'Hi there');
  assert.deepEqual(s.dates.map(x => [x.title, x.end_date, x.url]), [['Earlier', '', 'https://ok.org/x'], ['Later', '', '']]);
  assert.deepEqual(s.orgs, [{ group: 'all', name: 'A', url: '', text: '', contact: 'a@b.org' }]);
  assert.equal(s.groups.all.title, 'Open to all high schoolers', 'a blank heading falls back');
  assert.equal(s.groups.all.note, 'n');
  assert.equal(s.groups.adult.title, 'Adults');
  assert.deepEqual(db.servicePage({ dates: [], orgs: [] }).dates, [], 'an emptied list stays empty');
  assert.ok(db.publicConfig({}).service_page.orgs.length, 'public config carries the page');
});

test('calendar sync: the same date written two ways counts as one', () => {
  const same = db.sameCalendarTitle;
  assert.equal(same('FBLA Bingo Night', 'Bingo Night'), true);
  assert.equal(same('FBLA Bingo Night', 'Bingo'), true);
  assert.equal(same('State High FBLA Bingo Night!', 'bingo night'), true);
  assert.equal(same('General FBLA Meeting', 'FBLA Meeting'), true);
  // A plain meeting is not the fundraising meeting or the event prep meeting.
  assert.equal(same('FBLA Meeting', 'Fundraising Meeting'), false);
  assert.equal(same('Event Prep Meeting', 'Fundraising Meeting'), false);
  assert.equal(same('Holiday Party', 'Holiday Bash FBLA'), false);
});

test('calendar sync: a twin must be on an overlapping day', () => {
  const items = [
    { id: 1, title: 'FBLA Bingo Night', date: '2026-12-11' },
    { id: 2, title: 'FBLA states', date: '2027-04-11', end_date: '2027-04-14' },
  ];
  assert.equal(db.findCalendarTwin(items, { title: 'Bingo Night', date: '2026-12-11' }).id, 1);
  assert.equal(db.findCalendarTwin(items, { title: 'Bingo Night', date: '2026-12-12' }), null);
  assert.equal(db.findCalendarTwin(items, { title: 'FBLA States', date: '2027-04-12' }).id, 2);
  assert.equal(db.findCalendarTwin(items, { title: 'FBLA Meeting', date: '2026-12-11' }), null);
});
