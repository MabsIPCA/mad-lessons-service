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

