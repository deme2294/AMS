const assert = require('assert');

const dbPath = require.resolve('./models/db');
require.cache[dbPath] = {
    id: dbPath,
    filename: dbPath,
    loaded: true,
    exports: {},
};

const { requireAdminRole, ROLES } = require('./middleware/roleMiddleware');
const { hasMenuPermission } = require('./middleware/menuPermissionMiddleware');

const invoke = (roleId) => {
    const result = { next: false, status: null, body: null };
    const req = roleId === undefined ? {} : { user: { role_id: roleId } };
    const res = {
        status(status) {
            result.status = status;
            return this;
        },
        json(body) {
            result.body = body;
            return this;
        },
    };

    requireAdminRole(req, res, () => {
        result.next = true;
    });

    return result;
};

assert.strictEqual(invoke(ROLES.ADMIN).next, true);
assert.strictEqual(invoke(String(ROLES.ADMIN)).next, true);

const manager = invoke(ROLES.MANAGER);
assert.strictEqual(manager.status, 403);
assert.strictEqual(manager.next, false);

const anonymous = invoke(undefined);
assert.strictEqual(anonymous.status, 401);
assert.strictEqual(anonymous.next, false);

const adminMenuResult = { next: false };
hasMenuPermission('/services/add')(
   { user: { role_id: String(ROLES.ADMIN) } },
   { status() { return this; }, json() { return this; } },
   () => {
       adminMenuResult.next = true;
   }
).then(() => {
   assert.strictEqual(adminMenuResult.next, true);
   console.log('Strict service-catalog role checks passed.');
}).catch((error) => {
   console.error(error);
   process.exitCode = 1;
});
