import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { PersonListStack, type PersonListStackProps } from '../lib/personlist-stack';

function stageTemplate(stage: string): Template {
  const configPath = resolve(__dirname, '..', 'environments', `${stage}.json`);
  const config: PersonListStackProps['config'] = {
    ...JSON.parse(readFileSync(configPath, 'utf-8')),
    accountId: '123456789012',
  };
  const app = new App();
  return Template.fromStack(new PersonListStack(app, `PersonList-${stage}`, {
    config,
    env: { account: config.accountId, region: config.region },
  }));
}

test.each([
  ['dev', 'Delete', false],
  ['tst', 'Delete', false],
  ['acc', 'Retain', true],
  ['prd', 'Retain', true],
])('%s synthesizes its own API and table lifecycle', (stage, deletionPolicy, protectedTable) => {
  const template = stageTemplate(stage);

  template.hasResource('AWS::DynamoDB::GlobalTable', {
    DeletionPolicy: deletionPolicy,
    UpdateReplacePolicy: deletionPolicy,
    Properties: {
      Replicas: [{ DeletionProtectionEnabled: protectedTable }],
    },
  });
  template.hasResourceProperties('AWS::ApiGateway::RestApi', {
    Name: `person-service-${stage}`,
  });
  template.hasResourceProperties('AWS::ApiGateway::Stage', {
    StageName: `${stage}-v1`,
    AccessLogSetting: Match.absent(),
  });
  template.resourceCountIs('AWS::ApiGateway::Account', 0);
  template.resourceCountIs('AWS::CloudWatch::Alarm', 1);
  template.hasResourceProperties('AWS::CloudWatch::Alarm', {
    MetricName: '5XXError',
    Dimensions: [
      { Name: 'ApiName', Value: `person-service-${stage}` },
      { Name: 'Stage', Value: { Ref: template.getResourceId('AWS::ApiGateway::Stage') } },
    ],
    AlarmActions: Match.absent(),
  });
});

test('the pipe uses the default bus', () => {
  const template = stageTemplate('dev');
  const busArn = { 'Fn::GetAtt': [template.getResourceId('AWS::Events::EventBus'), 'Arn'] };

  template.hasResourceProperties('AWS::Pipes::Pipe', { Target: busArn });
  template.hasOutput('EventBusArn', { Value: busArn });
});
