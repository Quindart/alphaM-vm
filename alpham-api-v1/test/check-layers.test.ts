import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkImport, importsOf } from '../scripts/check-layers.ts';

const allowed = [
  ['server.ts', './app.ts'],
  ['server.ts', './models/db.ts'],
  ['app.ts', './services/auth.service.ts'],
  ['routes/routes.ts', '../controllers/auth.controller.ts'],
  ['routes/routes.ts', '../services/auth.service.ts'],
  ['routes/routes.ts', 'express'],
  ['middlewares/require-session.ts', '../cookies.ts'],
  ['controllers/auth.controller.ts', '../views/envelope.ts'],
  ['controllers/auth.controller.ts', './input.ts'],
  ['services/auth.service.ts', '../models/session.model.ts'],
  ['services/auth.service.ts', '../integrations/google.ts'],
  ['services/auth.service.ts', 'node:crypto'],
  ['models/session.model.ts', './user.model.ts'],
  ['models/db.ts', 'node:sqlite'],
  ['integrations/google.ts', 'jose'],
  ['views/envelope.ts', '../api.ts'],
] as const;

const blocked = [
  ['controllers/internal.controller.ts', '../models/feedback.model.ts', /controllers không được import models/],
  ['controllers/auth.controller.ts', '../middlewares/require-session.ts', /controllers không được import middlewares/],
  ['routes/routes.ts', '../models/db.ts', /routes không được import models/],
  ['middlewares/require-session.ts', '../models/user.model.ts', /middlewares không được import models/],
  ['services/auth.service.ts', '../controllers/auth.controller.ts', /services không được import controllers/],
  ['services/auth.service.ts', 'express', /services không được import express/],
  ['services/auth.service.ts', 'node:sqlite', /services không được import node:sqlite/],
  ['models/user.model.ts', '../services/auth.service.ts', /models không được import services/],
  ['models/user.model.ts', 'express', /models không được import express/],
  ['integrations/google.ts', '../models/user.model.ts', /integrations không được import models/],
  ['views/envelope.ts', '../errors.ts', /views không được import errors\.ts/],
  ['services/auth.service.ts', '../app.ts', /services không được import app\.ts/],
  ['errors.ts', './services/auth.service.ts', /errors\.ts không được import services/],
  ['helpers/x.ts', '../errors.ts', /helpers không phải là một tầng/],
] as const;

for (const [file, specifier] of allowed) {
  test(`cho phép ${file} import ${specifier}`, () => assert.equal(checkImport(file, specifier), undefined));
}

for (const [file, specifier, message] of blocked) {
  test(`chặn ${file} import ${specifier}`, () => assert.match(checkImport(file, specifier) ?? '', message));
}

test('đọc được mọi dạng import, kể cả import type, nhiều dòng và export từ file khác', () => {
  const source = `import a from 'a';\nimport type { B } from 'b';\nimport {\n  c,\n} from "c";\nimport 'd';\nexport { e } from 'e';\nawait import('f');`;
  assert.deepEqual(importsOf(source), ['a', 'b', 'c', 'd', 'e', 'f']);
});
