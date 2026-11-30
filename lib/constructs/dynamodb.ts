import * as cdk from "aws-cdk-lib";
import * as dynamodb from "aws-cdk-lib/aws-dynamodb";
import { Construct } from "constructs";

export interface PersonListDatabaseProps {
    disposable: boolean;
}

export class PersonListDatabase extends Construct {
    public readonly table: dynamodb.TableV2;

    constructor(
        scope: Construct,
        id: string,
        props: PersonListDatabaseProps
    ) {
        super(scope, id);
        this.table = new dynamodb.TableV2(this, "DynamoDbTable", {
            partitionKey: {
                name: "personId",
                type: dynamodb.AttributeType.STRING,
            },
            dynamoStream: dynamodb.StreamViewType.NEW_IMAGE,
            encryption: dynamodb.TableEncryptionV2.dynamoOwnedKey(),
            deletionProtection: !props.disposable,
            removalPolicy: props.disposable ? cdk.RemovalPolicy.DESTROY : cdk.RemovalPolicy.RETAIN,
        });
    }
}
