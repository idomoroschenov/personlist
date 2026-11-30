import * as cdk from "aws-cdk-lib";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as events from "aws-cdk-lib/aws-events";
import * as pipes from "aws-cdk-lib/aws-pipes";
import * as iam from "aws-cdk-lib/aws-iam";
import * as sqs from "aws-cdk-lib/aws-sqs";
import * as logs from "aws-cdk-lib/aws-logs";
import { Construct } from "constructs";

export interface PersonEventPipeProps {
    table: dynamodb.ITableV2;
    eventBus: events.IEventBus;
    deadLetterQueue: sqs.IQueue;
}

export class PersonEventPipe extends Construct {
    public readonly pipe: pipes.CfnPipe;
    constructor(scope: Construct, id: string, props: PersonEventPipeProps) {
        super(scope, id);

        const streamArn = props.table.tableStreamArn;

        if (!streamArn) {
            throw new Error("DynamoDB stream must be enabled");
        }

        const role = new iam.Role(this, "PipeRole", { assumedBy: new iam.ServicePrincipal("pipes.amazonaws.com"), });

        const streamGrant = props.table.grantStreamRead(role);
        const eventBusGrant = props.eventBus.grantPutEventsTo(role);
        const dlqGrant = props.deadLetterQueue.grantSendMessages(role);

        const logGroup = new logs.LogGroup(this, "LogGroup", { deletionProtectionEnabled: false, removalPolicy: cdk.RemovalPolicy.DESTROY })

        this.pipe = new pipes.CfnPipe(this, "PersonListPipe", {
            description: "Publish events configured from DynamoDB Streams",

            roleArn: role.roleArn,
            desiredState: "RUNNING",

            logConfiguration: {
                level: "ERROR",
                cloudwatchLogsLogDestination: {
                    logGroupArn: logGroup.logGroupArn,
                },
            },

            source: streamArn,
            target: props.eventBus.eventBusArn,

            sourceParameters: {
                dynamoDbStreamParameters: {
                    startingPosition: "TRIM_HORIZON",
                    batchSize: 10,
                    maximumRetryAttempts: 10,
                    maximumRecordAgeInSeconds: cdk.Duration.hours(23).toSeconds(),

                    deadLetterConfig: {
                        arn: props.deadLetterQueue.queueArn,
                    },
                },
                filterCriteria: {
                    filters: [{
                        pattern: JSON.stringify({
                            eventName: ["INSERT"],
                        }),
                    }],
                },
            },
            targetParameters: {
                eventBridgeEventBusParameters: {
                    source: "person-list-service",
                    detailType: "person-created-event",
                },
                inputTemplate: JSON.stringify({
                    eventId: "person-created:<$.dynamodb.NewImage.personId.S>",
                    personId: "<$.dynamodb.NewImage.personId.S>",
                    occurredAt: "<$.dynamodb.NewImage.createdAt.S>",
                    version: 1,
                }),
            },
        });

        streamGrant.applyBefore(this.pipe);
        eventBusGrant.applyBefore(this.pipe);
        dlqGrant.applyBefore(this.pipe);
    }
}