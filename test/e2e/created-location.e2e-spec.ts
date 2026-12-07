import request from 'supertest';
import { ids, provision, startApp, USERS, type E2eApp, type UserName } from './support/app.js';

let e2e: E2eApp;

// owner is "alice" and other is "bob" (their RMU display names).
beforeAll(async () => {
  e2e = await startApp();
  await provision(e2e, 'owner', 'other', 'admin');
});

afterAll(async () => {
  await e2e?.stop();
});

const post = (path: string, user: UserName, body?: object) =>
  request(e2e.server).post(`/v1/${path}`).set('Authorization', e2e.auth(user)).send(body);

// Every creation answers 201 with the address of what it created, relative to the address of the request: the gateway
// serves the API under a prefix it strips, so an absolute path would point outside the API.
describe('Location of a created resource', () => {
  it('is the friendship of a request, which its participants read there', async () => {
    const response = await post('friendships', 'owner', { addresseeName: 'bob' });
    expect(response.status).toBe(201);
    const id = (response.body as { id: string }).id;
    expect(response.headers.location).toBe(`friendships/${id}`);
    const read = await request(e2e.server).get(`/v1/${response.headers.location}`).set('Authorization', e2e.auth('other'));
    expect(read.status).toBe(200);
    expect((read.body as { id: string }).id).toBe(id);
  });

  it('is the invite of a friend invite', async () => {
    const response = await post('friend-invites', 'owner');
    expect(response.status).toBe(201);
    expect(response.headers.location).toBe(`friend-invites/${(response.body as { id: string }).id}`);
  });

  it('is the message of a message sent', async () => {
    const response = await post('user-messages', 'admin', { recipientId: USERS.other.sub, message: 'Welcome', type: 'info' });
    expect(response.status).toBe(201);
    expect(response.headers.location).toBe(`user-messages/${(response.body as { id: string }).id}`);
  });

  it('is the activation code when one is created', async () => {
    const response = await post('activation-codes', 'admin', { features: ['core-law'] });
    expect(response.status).toBe(201);
    const [code] = response.body as { id: string }[];
    expect(response.headers.location).toBe(`activation-codes/${code.id}`);
    const read = await request(e2e.server).get(`/v1/${response.headers.location}`).set('Authorization', e2e.auth('admin'));
    expect(read.status).toBe(200);
  });

  it('is the search that returns the activation codes when several are created', async () => {
    const response = await post('activation-codes', 'admin', { features: ['core-law'], count: 3 });
    expect(response.status).toBe(201);
    const created = (response.body as { id: string }[]).map(code => code.id);
    expect(response.headers.location).toBe(`activation-codes?q=id=in=(${created.join(',')})`);
    const read = await request(e2e.server).get(`/v1/${response.headers.location}`).set('Authorization', e2e.auth('admin'));
    expect(read.status).toBe(200);
    expect(ids(read.body).sort()).toEqual([...created].sort());
  });

  it('is not sent by the actions that create nothing', async () => {
    const { token } = (await post('friend-invites', 'other')).body as { token: string };
    const checked = await post('friend-invites/check', 'owner', { token });
    expect(checked.status).toBe(200);
    expect(checked.headers.location).toBeUndefined();
  });
});
