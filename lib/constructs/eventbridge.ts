import * as events from "aws-cdk-lib/aws-events";
import { Construct } from "constructs";

export interface PersonListEventsBusProps {
    existingBusArn?: string;
}

export class PersonListEventsBus extends Construct {
    public readonly bus: events.IEventBus;

    constructor(scope: Construct, id: string, props: PersonListEventsBusProps = {}) {
        super(scope, id);

        this.bus = props.existingBusArn ? events.EventBus.fromEventBusArn(this, "ImportedEventsBus", props.existingBusArn) :
            new events.EventBus(this, "EventsBus", { description: "Events Bus for PersonList service", });
    }
}