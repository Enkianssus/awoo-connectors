import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const testDirectory = path.dirname(fileURLToPath(import.meta.url));
const repositoryDirectory = path.resolve(testDirectory, '..');
const generatorPath = path.join(repositoryDirectory, 'scripts', 'update-catalog-v2.mjs');
const workflowPath = path.join(
  repositoryDirectory,
  '.github',
  'workflows',
  'release-connector.yml'
);

const v1Catalog = JSON.parse(
  fs.readFileSync(path.join(repositoryDirectory, 'catalog.json'), 'utf8')
);
assert.equal(v1Catalog.schemaVersion, 1, 'the legacy catalog must remain schema v1');
for (const [id, entry] of Object.entries(v1Catalog.connectors)) {
  assert.ok(entry.asset, `v1 ${id} must retain its legacy package`);
  assert.ok(entry.awooPackage, `v1 ${id} must retain its Awoo full package`);
  assert.ok(entry.frameworkDependent, `v1 ${id} must retain its legacy small package`);
  assert.ok(
    entry.awooFrameworkDependent,
    `v1 ${id} must retain its Awoo small package`
  );
}

const v2Catalog = JSON.parse(
  fs.readFileSync(path.join(repositoryDirectory, 'catalog-v2.json'), 'utf8')
);
assert.equal(v2Catalog.schemaVersion, 2);
assert.equal(v2Catalog.repository, 'Enkianssus/awoo-connectors');
assert.equal(v2Catalog.publicKeyId, 'bilincm-connectors-2026-01');
for (const [id, entry] of Object.entries(v2Catalog.connectors)) {
  const requiresWebCore = id === 'qqmusic'
    && ['22.61.2', '22.61.3', '22.61.4'].includes(entry.version);
  const requiresProfileCore = id === 'qqmusic' && /^22\.(?:76|80|82)\./.test(entry.version);
  assert.equal(entry.minimumCoreVersion, requiresProfileCore ? '1.2.5'
    : requiresWebCore ? '1.2.1' : '1.1.10', `v2 ${id} core boundary`);
  assert.ok(entry.package, `v2 ${id} must have a package`);
  assert.equal(entry.package.deployment, 'framework-dependent');
  assert.match(
    entry.package.asset,
    new RegExp(`^awoo-connector-${id}-.+-framework-dependent\\.zip$`)
  );
  assert.match(entry.package.downloadUrl, /\/connectors\/v2\/download\//);
  for (const forbidden of [
    'asset',
    'runtime',
    'awooPackage',
    'frameworkDependent',
    'awooFrameworkDependent'
  ]) {
    assert.equal(
      Object.hasOwn(entry, forbidden),
      false,
      `v2 ${id} must not expose the v1 ${forbidden} field`
    );
  }
}

const workflow = fs.readFileSync(workflowPath, 'utf8');
assert.match(workflow, /scripts\/update-catalog-v2\.mjs/);
assert.match(workflow, /git add catalog-v2\.json/);
assert.doesNotMatch(workflow, /scripts\/update-catalog\.mjs/);
assert.doesNotMatch(workflow, /legacyAsset|legacy_asset|legacyFramework/);
assert.doesNotMatch(workflow, /--self-contained true/);
assert.match(workflow, /frameworkAsset\.sig/);
assert.match(workflow, /frameworkAsset\.sha256/);
for (const suite of [
  'QQMusicWindowTitleParser.Tests',
  'QQMusicWrongNextRecoveryPolicy.Tests',
  'QQMusicExternalProfile.Tests',
  'QQMusicNativeSupport.Tests',
  'ConnectorRuntimeShutdown.Tests',
  'QQMusicPlaybackAnchorPolicy.Tests.ps1',
  'QQMusicNativeNextTransportPolicy.Tests.ps1'
]) assert.ok(workflow.includes(suite), `QQ native release validates ${suite}`);
assert.doesNotMatch(workflow, /QQMusicWeb(?:Protocol|Status|BackendPolicy)\.Tests/);
assert.doesNotMatch(workflow, /QQMusicNativeWindowInspection\.Tests/);
assert.match(workflow, /Restored QQ native framework-dependent package must not contain/);
assert.match(workflow, /@\('Awoo\.QqWebBridge\.exe', 'coreclr\.dll', 'hostfxr\.dll', 'clrjit\.dll'\)/);
assert.match(workflow, /if \(Test-Path -LiteralPath \(Join-Path \$frameworkOutput \$forbiddenFile\)\)/);
assert.match(workflow, /Packaged QQ Music profile does not match source profile/);
assert.match(workflow, /github\.ref_name != 'qqmusic-v22\.76\.1'/);
assert.match(workflow, /github\.ref_name != 'qqmusic-v22\.80\.1'/);
assert.match(workflow, /github\.ref_name != 'qqmusic-v22\.82\.1'/);

const temporaryDirectory = fs.mkdtempSync(
  path.join(os.tmpdir(), 'awoo-connector-catalog-v2-')
);
try {
  fs.writeFileSync(
    path.join(temporaryDirectory, 'catalog-v2.json'),
    `${JSON.stringify({
      schemaVersion: 2,
      generatedAt: null,
      repository: 'Enkianssus/awoo-connectors',
      publicKeyId: 'bilincm-connectors-2026-01',
      connectors: {}
    }, null, 2)}\n`,
    'utf8'
  );

  const validAsset =
    'awoo-connector-kugou-20.1.42.1-win-x86-framework-dependent.zip';
  const validHash = 'a'.repeat(64);
  const validSignature = 'A'.repeat(43) + '=';
  const validRun = spawnSync(
    process.execPath,
    [
      generatorPath,
      'kugou',
      '20.1.42.1',
      validAsset,
      validHash,
      validSignature,
      '1234',
      'win-x86',
      '8.0'
    ],
    { cwd: temporaryDirectory, encoding: 'utf8' }
  );
  assert.equal(validRun.status, 0, validRun.stderr || validRun.stdout);
  const generated = JSON.parse(
    fs.readFileSync(path.join(temporaryDirectory, 'catalog-v2.json'), 'utf8')
  );
  assert.equal(generated.connectors.kugou.minimumCoreVersion, '1.1.10');
  assert.equal(Object.hasOwn(generated.connectors.kugou, 'runtime'), false);
  assert.deepEqual(generated.connectors.kugou.package, {
    deployment: 'framework-dependent',
    runtime: 'win-x86',
    runtimeChannel: '8.0',
    asset: validAsset,
    size: 1234,
    sha256: validHash,
    signature: validSignature,
    downloadUrl:
      'https://app.enkianss.us/connectors/v2/download/kugou/20.1.42.1/'
      + validAsset
  });
  assert.equal(Object.hasOwn(generated.connectors.kugou, 'awooPackage'), false);

  const nativeQqTestedVersions = '22.22 / 22.41 / 22.51 / 22.52 / 22.60 / 22.61 / 22.71';
  for (const [id, version, runtime, expectedCore, expectedTested] of [
    ['qqmusic', '22.61.1', 'win-x86', '1.1.10', nativeQqTestedVersions],
    ['qqmusic', '22.61.2', 'win-x86', '1.2.1', '22.61'],
    ['qqmusic', '22.61.3', 'win-x86', '1.2.1', '22.61'],
    ['qqmusic', '22.61.4', 'win-x86', '1.2.1', '22.61'],
    ['qqmusic', '22.61.5', 'win-x86', '1.1.10', nativeQqTestedVersions],
    ['qqmusic', '22.71.1', 'win-x86', '1.1.10', nativeQqTestedVersions],
    ['qqmusic', '22.71.5', 'win-x86', '1.1.10', nativeQqTestedVersions],
    ['qqmusic', '22.76.1', 'win-x86', '1.2.5', '22.71 / 22.76'],
    ['qqmusic', '22.76.2', 'win-x86', '1.2.5', '22.71 / 22.76'],
    ['qqmusic', '22.80.1', 'win-x86', '1.2.5', '22.71 / 22.76 / 22.80'],
    ['qqmusic', '22.80.2', 'win-x86', '1.2.5', '22.71 / 22.76 / 22.80'],
    ['qqmusic', '22.82.1', 'win-x86', '1.2.5', '22.71 / 22.76 / 22.80 / 22.82'],
    ['qqmusic', '22.82.2', 'win-x86', '1.2.5', '22.71 / 22.76 / 22.80 / 22.82'],
    ['netease', '3.1.38.205386.2', 'win-x64', '1.1.10'],
    ['folia', '1.1.4', 'win-x86', '1.1.10']
  ]) {
    const generatedRun = spawnSync(process.execPath, [
      generatorPath, id, version,
      `awoo-connector-${id}-${version}-${runtime}-framework-dependent.zip`,
      validHash, validSignature, '1234', runtime, '8.0'
    ], { cwd: temporaryDirectory, encoding: 'utf8' });
    assert.equal(generatedRun.status, 0, generatedRun.stderr || generatedRun.stdout);
    const current = JSON.parse(fs.readFileSync(path.join(temporaryDirectory, 'catalog-v2.json'), 'utf8'));
    assert.equal(current.connectors[id].minimumCoreVersion, expectedCore);
    assert.equal(current.connectors[id].protocolVersion, 1);
    assert.deepEqual(current.connectors.kugou, generated.connectors.kugou,
      'publishing another connector must retain the unrelated catalog entry');
    if (id === 'qqmusic') {
      assert.equal(current.connectors[id].testedPlayerVersion, expectedTested);
      assert.equal(current.connectors[id].playerVersionPolicy, '22.*');
      assert.equal(current.connectors[id].version, version);
      assert.equal(current.connectors[id].package.runtime, 'win-x86');
    }
  }

  const invalidRun = spawnSync(
    process.execPath,
    [
      generatorPath,
      'kugou',
      '20.1.42.1',
      'bilincm-connector-kugou-20.1.42.1-win-x86.zip',
      validHash,
      validSignature,
      '1234',
      'win-x86',
      '8.0'
    ],
    { cwd: temporaryDirectory, encoding: 'utf8' }
  );
  assert.notEqual(invalidRun.status, 0, 'legacy assets must be rejected by v2');
  assert.match(
    `${invalidRun.stdout}\n${invalidRun.stderr}`,
    /framework-dependent asset name/
  );
} finally {
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
}

console.log('catalog-v2-policy.test.mjs passed.');
