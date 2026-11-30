import * as cdk from "aws-cdk-lib";
import * as sqs from "aws-cdk-lib/aws-sqs";
import { Construct } from "constructs";

export class PersonListQueues extends Construct {
    public readonly deadLetterQueue: sqs.Queue;

    constructor(scope: Construct, id: string) {
        super(scope, id);

        this.deadLetterQueue = new sqs.Queue(
            this,
            "PersonListDeadLetterQueue",
            {
                retentionPeriod: cdk.Duration.days(14),
                encryption: sqs.QueueEncryption.SQS_MANAGED,
                enforceSSL: true,
            }
        );
    }
}