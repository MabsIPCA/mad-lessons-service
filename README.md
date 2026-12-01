[![Test][gha-test-badge]][gha-test-url] [![Publish Docker image][gha-build-badge]][gha-build-url] [![codecov-badge]][codecov]

<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="200" alt="Nest Logo" /></a>
</p>


[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456

[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">MAD Goat lesson service.</p>
    <p align="center">

## Description

The MAD Lessons API serves training content and records learner progress. It uses
PostgreSQL and Keycloak. The seven [Kubernetes lessons](docs/kubernetes-lessons/README.md)
seed on startup and support live verification in Kubernetes deployments. Files
under `Assets/lessons/oss` are source drafts with companion
[step-by-step exercises](docs/oss-lessons.md). The legacy lesson catalog uses a
separate seed source.

## Installation

Use Yarn Classic and the committed `yarn.lock` for local builds and CI.

```bash
$ yarn install --frozen-lockfile
```

## Running the app

```bash
# development
$ yarn run start

# watch mode
$ yarn run start:dev

# production mode
$ yarn run start:prod
```

### Lesson images

Set `LESSON_IMAGES_S3_ENDPOINT` to the S3-compatible endpoint reachable from the
lesson service and provide AWS CLI credentials with permission to write objects
under `images/`. The bucket defaults to `mad-images` and must already exist.
The UI's `VITE_OBJECT_STORAGE_BASE_URL` must point to the browser-readable URL
for that bucket.

When the endpoint is configured, the service uploads the bundled SVGs before
listening on every start. A failed upload fails startup so the service manager
can retry. Leave the endpoint unset for environments without object storage.
The production Docker image includes the AWS CLI and SVGs. For local starts with
uploads enabled, install the AWS CLI and put it on your PATH.

## Test

```bash
# unit tests
$ yarn run test

# e2e tests
$ yarn run test:e2e

# test coverage
$ yarn run test:cov
```

## Support

[gha-test-badge]: https://github.com/MAD-Goat-Project/mad-lessons-service/actions/workflows/test.yml/badge.svg

[gha-test-url]: https://github.com/MAD-Goat-Project/mad-lessons-service/actions/workflows/test.yml

[gha-build-badge]: https://github.com/MAD-Goat-Project/mad-lessons-service/actions/workflows/publish.yml/badge.svg

[gha-build-url]: https://github.com/MAD-Goat-Project/mad-lessons-service/actions/workflows/publish.yml


[codecov]: https://codecov.io/gh/MAD-Goat-Project/mad-lessons-service

[codecov-badge]: https://codecov.io/gh/MAD-Goat-Project/mad-lessons-service/graph/badge.svg?token=48RIIR4CKN

