import * as cdk from "aws-cdk-lib";
import * as cloudwatch from "aws-cdk-lib/aws-cloudwatch";
import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as lambda from "aws-cdk-lib/aws-lambda";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import * as pipes from "aws-cdk-lib/aws-pipes";
import * as sqs from "aws-cdk-lib/aws-sqs";
import { Construct } from "constructs";


export interface PersonMonitoringProps {
    restApi: apigateway.IRestApi;
    createPerson: lambda.IFunction;
    listPersons: lambda.IFunction;
    table: dynamodb.ITableV2;
    pipe: pipes.CfnPipe;
    deadLetterQueue: sqs.IQueue;
}

export class PersonMonitoring extends Construct {
    constructor(scope: Construct, id: string, props: PersonMonitoringProps) {
        super(scope, id);

        const metricOptions: cloudwatch.MetricOptions = {
            period: cdk.Duration.minutes(5),
            statistic: "Sum",
        }

        const stage = props.restApi.deploymentStage;

        this.createAlarm("ApiServerErrors", stage.metricServerError(metricOptions), 1)

    }

    private createAlarm(id: string, metric: cloudwatch.IMetric, threshold: number, evaluationPeriods: number = 1): void {
        new cloudwatch.Alarm(this, id, { metric, threshold, evaluationPeriods, comparisonOperator: cloudwatch.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD, });
    }
}
