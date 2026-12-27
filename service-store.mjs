import { randomUUID } from 'node:crypto';

export const requestStatuses = {baru:'Baru',diproses:'Diproses',selesai:'Selesai',ditolak:'Ditolak'};
export const requestReference = id => 'BSK-'+id.slice(0,8).toUpperCase();

export function serviceStore(db) {
  db.exec(`
    PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS service_requests (
      id TEXT PRIMARY KEY, service_id TEXT NOT NULL, service_title TEXT NOT NULL,
      name TEXT NOT NULL, contact TEXT NOT NULL, message TEXT NOT NULL,
      requested_date TEXT NOT NULL DEFAULT '', participants INTEGER,
      status TEXT NOT NULL CHECK (status IN ('baru','diproses','selesai','ditolak')),
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS service_requests_filter
      ON service_requests (status, created_at DESC);
    CREATE TABLE IF NOT EXISTS service_request_events (
      sequence INTEGER PRIMARY KEY, request_id TEXT NOT NULL REFERENCES service_requests(id),
      status TEXT NOT NULL, actor TEXT NOT NULL, note TEXT NOT NULL, created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS service_request_history ON service_request_events(request_id, sequence);
    CREATE TABLE IF NOT EXISTS service_referrals (
      service_id TEXT NOT NULL, service_title TEXT NOT NULL, target TEXT NOT NULL, day TEXT NOT NULL,
      visits INTEGER NOT NULL, PRIMARY KEY(service_id,target,day)
    );
  `);
  const insert = db.prepare(`INSERT OR IGNORE INTO service_requests
    (id,service_id,service_title,name,contact,message,requested_date,participants,status,created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?)`);
  const event = db.prepare('INSERT INTO service_request_events(request_id,status,actor,note,created_at) VALUES (?,?,?,?,?)');
  const row = db.prepare('SELECT * FROM service_requests WHERE id=?');
  const history = db.prepare('SELECT * FROM service_request_events WHERE request_id=? ORDER BY sequence DESC');
  const setStatus = db.prepare('UPDATE service_requests SET status=? WHERE id=?');
  const countNew = db.prepare("SELECT count(*) AS total FROM service_requests WHERE status='baru'");
  const referrals = db.prepare(`
    INSERT INTO service_referrals(service_id,service_title,target,day,visits) VALUES (?,?,?,?,1)
    ON CONFLICT(service_id,target,day) DO UPDATE SET visits=visits+1,service_title=excluded.service_title
  `);
  const summary = db.prepare(`
    SELECT service_id, target, max(service_title) AS service_title, sum(visits) AS visits, max(day) AS last_day
    FROM service_referrals GROUP BY service_id,target ORDER BY last_day DESC, service_title
  `);
  const filter = `WHERE (?='' OR status=?) AND (?='' OR service_id=?)
    AND (?='' OR instr(lower(name || ' ' || service_title || ' ' || contact || ' bsk-' || substr(id,1,8)),lower(?))>0)`;
  const list = db.prepare('SELECT * FROM service_requests '+filter+' ORDER BY created_at DESC,id DESC LIMIT 25 OFFSET ?');
  const count = db.prepare('SELECT count(*) AS total FROM service_requests '+filter);
  const types = db.prepare('SELECT service_id, max(service_title) AS title FROM service_requests GROUP BY service_id ORDER BY title');

  return {
    migrate(inbox,services) {
      for (const item of inbox) {
        const service = services.find(entry=>entry.title===item.service);
        const status=item.done?'selesai':'baru';
        if (insert.run(item.id,service?.id||'lama',item.service,item.name,item.contact,item.message,'',null,status,item.when).changes) {
          event.run(item.id,status,'Migrasi','Dipindahkan dari kotak masuk sebelumnya.',item.when);
        }
      }
    },
    create(service,values) {
      const id=randomUUID();
      const now=new Date().toISOString();
      insert.run(id,service.id,service.title,values.name,values.contact,values.message,values.date,values.participants,'baru',now);
      event.run(id,'baru','Jamaah','Permohonan diterima.',now);
      return id;
    },
    get(id) { return row.get(id); },
    history(id) { return history.all(id); },
    status(id,status,actor,note) {
      setStatus.run(status,id);
      event.run(id,status,actor,note,new Date().toISOString());
    },
    countNew() { return countNew.get().total; },
    list({status,service,query,page}) {
      const params=[status,status,service,service,query,query];
      const total=count.get(...params).total;
      const pages=Math.max(1,Math.ceil(total/25));
      const current=Math.min(page,pages);
      return {rows:list.all(...params,(current-1)*25),total,pages,current,types:types.all()};
    },
    recordReferral(service,day) { referrals.run(service.id,service.title,service.link,day); },
    referrals() { return summary.all(); },
  };
}
