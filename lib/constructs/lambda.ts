import * as cdk from "aws-cdk-lib";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as nodejs from "aws-cdk-lib/aws-lambda-nodejs";
import * as logs from "aws-cdk-lib/aws-logs";
import * as path from "node:path";
import { Construct } from "constructs";

export interface PersonFunctionsConfig {
    logLevel: "DEBUG" | "INFO" | "WARN" | "ERROR";
}

export interface PersonFunctionsProps extends PersonFunctionsConfig {
    table: dynamodb.ITableV2;
} // why a separate props interface

export class PersonFunctions extends Construct {
    public readonly createPerson: nodejs.NodejsFunction;
    public readonly listPersons: nodejs.NodejsFunction;

    constructor(scope: Construct, id: string, props: PersonFunctionsProps) {
        super(scope, id);

        const commonProps: nodejs.NodejsFunctionProps = {
            runtime: lambda.Runtime.NODEJS_24_X,
            architecture: lambda.Architecture.ARM_64,

            handler: "handler",
            memorySize: 256,
            timeout: cdk.Duration.seconds(10),

            environment: {
                PERSON_TABLE_NAME: props.table.tableName,
                POWERTOOLS_SERVICE_NAME: "person-list-service",
                POWERTOOLS_LOG_LEVEL: props.logLevel,
            },
        };

        this.createPerson = new nodejs.NodejsFunction(this, "CreatePerson", {
            ...commonProps,

            description: "Creates a new person",
            entry: path.resolve(__dirname, "../../src/create-person.ts"),

            logGroup: new logs.LogGroup(this, "CreatePersonLogGroup", {
                removalPolicy: cdk.RemovalPolicy.DESTROY
            }),
        });
        props.table.grant(this.createPerson, "dynamodb:PutItem");

        this.listPersons = new nodejs.NodejsFunction(this, "ListPersons", {
            ...commonProps,

            description: "Creates a new person",
            entry: path.resolve(__dirname, "../../src/list-persons.ts"),

            logGroup: new logs.LogGroup(this, "ListPersonsLogGroup", {
                removalPolicy: cdk.RemovalPolicy.DESTROY
            }),
        });
        props.table.grant(this.listPersons, "dynamodb:Scan");
    }
}