import { OpenAIAgentsProvider } from '@corsair-dev/mcp';
import { Agent, run, tool } from '@openai/agents';
import { corsair } from './src/server/corsair';
import * as readline from 'readline';

async function main() {
    const provider = new OpenAIAgentsProvider();
    const tools = provider.build({ corsair, tool });

    const agent = new Agent({
        name: 'corsair-agent',
        model: 'gpt-4.1',
        instructions:
            'You are Magic Secretary — a Hinglish-speaking email and calendar assistant. ' +
            'You have access to Corsair tools for Gmail and Google Calendar. ' +
            'Use list_operations to discover available APIs, get_schema to understand arguments, ' +
            'and run_script to execute them. Respond in Hinglish when talking to the user.',
        tools,
    });

    // const result = await run(agent, 'Use Corsair. List my GitHub repos.');
    // console.log(result.finalOutput);

//     const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
// rl.question('Ask: ', async (question) => {
//     const result = await run(agent, question);
//     console.log(result.finalOutput);
//     rl.close();
// });

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
while (true) {
    const question = await new Promise<string>((resolve) => {
        rl.question('Ask: ', resolve);
    });
    if (question.toLowerCase() === 'exit') break;
    const result = await run(agent, question);
    console.log(result.finalOutput);
}
rl.close();
}

main().catch(console.error);