# Person Service CDK

A serverless microservice for creating and retrieving persons, built with TypeScript and AWS CDK. The service persists person data in DynamoDB and publishes a `person-created-event` when a new person is created.

## Architecture

The services used for setting up the application:

- **API Gateway REST API** — Exposes the GET and POST `/person` endpoints.
- **AWS Lambda** — Handles request validation, business logic and database operations.
- **DynamoDB** — Stores person records using on-demand capacity.
- **DynamoDB Streams** — Captures newly created person records.
- **EventBridge Pipes** — Filters, transforms and forwards creation events to EventBridge.
- **EventBridge** — Distributes domain events to interested microservices.
- **SQS** — Acts as a dead-letter queue for failed event processing.
- **CloudWatch** — Provides logging, metrics and alarms.

All application infrastructure is provisioned using AWS CDK and uses managed, serverless AWS services.

## How it works

When a person is created:

1. API Gateway receives a `POST /person` request.
2. Lambda validates the request.
3. A unique person ID and creation timestamp are generated.
4. The person is stored in DynamoDB.
5. The API returns `201 Created`.
6. DynamoDB Streams captures the inserted record.
7. EventBridge Pipes publishes a `person-created-event` to the EventBridge event bus.

Event publication is asynchronous and decoupled from the API request.

The `GET /person` endpoint retrieves existing persons from DynamoDB.

## Prerequisites

- Node.js 24
- npm
- AWS CLI
- AWS credentials with sufficient deployment permissions
- A bootstrapped AWS CDK environment

## Deployment

The service supports deploying to DEV, TST, ACC and PRD environments.

Choose an environment file under `environments/` and replace `<account-id>` with its 12-digit AWS account ID. Check the `region` before deploying.

Install the project dependencies:

```shell
npm ci
```

Bootstrap each AWS account and Region once before its first deployment:

```shell
cdk bootstrap -c config=dev.json
```

For the DEV environment, run the following commands with AWS credentials for the configured account:

```shell
cdk synth -c config=dev.json
cdk diff -c config=dev.json
cdk deploy -c config=dev.json
```

To deploy another environment, replace `dev.json` with `acc.json` or `prd.json` and use the corresponding AWS credentials.

The API output provides the base URL for the deployed environment, for example:

```text
https://<api-id>.execute-api.eu-central-1.amazonaws.com/dev-v1/
```

Append `person` to access the GET and POST endpoints.

## API usage

| Method | Endpoint | Description |
|---|---|---|
| POST | `/person` | Create a new person |
| GET | `/person` | Retrieve existing persons |

Set the API URL before running the examples:

```shell
API_URL="https://<api-id>.execute-api.eu-central-1.amazonaws.com/dev-v1"
```

### Create a person

```shell
curl -i -X POST "${API_URL%/}/person" \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "FirstName",
    "lastName": "LastName",
    "phoneNumber": "+31600000001",
    "address": {
      "street": "Museumstraat",
      "houseNumber": "1",
      "postalCode": "1071 AB",
      "city": "Amsterdam",
      "country": "NL"
    }
  }'
```

A successful request returns `201 Created`, including the generated `personId` and `createdAt` attributes.

Invalid requests return `400 Bad Request` with validation errors.

### Retrieve persons

```shell
curl -i "${API_URL%/}/person"
```

A successful request returns `200 OK` with a JSON array containing the retrieved persons.

## Building and testing

Type-check and build the project:

```shell
npm run build
```

Run the CDK tests:

```shell
npm test
```
