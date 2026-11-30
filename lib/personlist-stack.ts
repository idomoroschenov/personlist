import * as cdk from 'aws-cdk-lib/core';
import { Construct } from 'constructs';

import { PersonListDatabase, PersonListDatabaseProps } from './constructs/dynamodb';
import { PersonListEventsBus, PersonListEventsBusProps } from './constructs/eventbridge';
import { PersonListQueues } from './constructs/sqs';
import { PersonEventPipe } from "./constructs/eventbridge-pipe";
import { PersonFunctions, PersonFunctionsConfig } from "./constructs/lambda";
import { PersonApi } from './constructs/api-gateway';
import { PersonMonitoring } from './constructs/monitoring';

export interface PersonListStackProps extends cdk.StackProps {
  config: {
    stage: string;
    accountId: string;
    region: string;
    dynamodb: PersonListDatabaseProps;
    eventbridge?: PersonListEventsBusProps;
    lambda: PersonFunctionsConfig;
  };
}

export class PersonListStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props: PersonListStackProps) {
    super(scope, id, props);

    const database = new PersonListDatabase(this, "PersonListDatabase", props.config.dynamodb);
    const eventbus = new PersonListEventsBus(this, "PersonListEventsBus", props.config.eventbridge);
    const queues = new PersonListQueues(this, "PersonListQueues");
    const eventPipe = new PersonEventPipe(this, "PersonEventPipe", {
      table: database.table,
      eventBus: eventbus.bus,
      deadLetterQueue: queues.deadLetterQueue,
    });
    const functions = new PersonFunctions(this, "PersonFunctions", { ...props.config.lambda, table: database.table });
    const api = new PersonApi(this, "PersonApi", {
      stage: props.config.stage,
      createPerson: functions.createPerson,
      listPersons: functions.listPersons,
    });
    new PersonMonitoring(this, "PersonMonitoring", {
      restApi: api.restApi,
      createPerson: functions.createPerson,
      listPersons: functions.listPersons,
      table: database.table,
      pipe: eventPipe.pipe,
      deadLetterQueue: queues.deadLetterQueue,
    });
    new cdk.CfnOutput(this, "EventBusArn", { value: eventbus.bus.eventBusArn });
  }
}
