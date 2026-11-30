import * as apigateway from "aws-cdk-lib/aws-apigateway";
import * as lambda from "aws-cdk-lib/aws-lambda";
import { Construct } from "constructs";

export interface PersonApiProps {
    stage: string;
    createPerson: lambda.IFunction;
    listPersons: lambda.IFunction;
}

export class PersonApi extends Construct {
    public readonly restApi: apigateway.RestApi;

    constructor(scope: Construct, id: string, props: PersonApiProps) {
        super(scope, id);

        this.restApi = new apigateway.RestApi(this, "RestApi", {
            restApiName: `person-service-${props.stage}`,
            description: "REST API for the Person Service",
            cloudWatchRole: false,

            endpointTypes: [
                apigateway.EndpointType.REGIONAL,
            ],

            deployOptions: {
                stageName: `${props.stage}-v1`,
            },

        });

        const person = this.restApi.root.addResource("person");

        person.addMethod("POST", new apigateway.LambdaIntegration(props.createPerson));
        person.addMethod("GET", new apigateway.LambdaIntegration(props.listPersons));
    }
}
