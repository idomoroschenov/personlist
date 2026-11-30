#!/home/linuxbrew/.linuxbrew/opt/node/bin/node
import * as cdk from 'aws-cdk-lib/core';
import { PersonListStack } from '../lib/personlist-stack';
import { copyFile, readFileSync } from 'fs';
import { resolve } from 'path';

const app = new cdk.App();

const configFile = app.node.tryGetContext("config");

if (!["dev.json", "tst.json", "acc.json", "prd.json"].includes(configFile)) {
  throw new Error("Specify a valid config file using -c config=''");
}

const config = JSON.parse(
  readFileSync(resolve("environments", configFile), "utf-8")
);

new PersonListStack(app, `PersonList-${config.stage}`, {
  /* If you don't specify 'env', this stack will be environment-agnostic.
   * Account/Region-dependent features and context lookups will not work,
   * but a single synthesized template can be deployed anywhere. */

  /* Uncomment the next line to specialize this stack for the AWS Account
   * and Region that are implied by the current CLI configuration. */
  // env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION },

  /* Uncomment the next line if you know exactly what Account and Region you
   * want to deploy the stack to. */
  // env: { account: '123456789012', region: 'us-east-1' },

  /* For more information, see https://docs.aws.amazon.com/cdk/latest/guide/environments.html */
  config,
  env: {
    account: config.accountId,
    region: config.region,
  },
});
