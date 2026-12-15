// The only file that talks to the Claude API.
const Anthropic = require('@anthropic-ai/sdk');

// List prices in US dollars per million tokens. Check them when you change the model:
// https://platform.claude.com/docs/en/about-claude/pricing
const PRICES = { 'claude-sonnet-5-5': { input: 2, output: 10 } };

let firstSuccessShown = false;

// What this process has used so far.
const usage = { calls: 0, inputTokens: 0, outputTokens: 0, costUsd: 0 };

function addUsage(model, { input_tokens: input, output_tokens: output }) {
  usage.calls += 1;
  usage.inputTokens += input;
  usage.outputTokens += output;
  const price = PRICES[model];
  // Without a known price, show no cost instead of a wrong one.
  if (!price || usage.costUsd === null) usage.costUsd = null;
  else usage.costUsd += (input * price.input + output * price.output) / 1e6;
}

function getUsage() {
  return { ...usage };
}

// Describes an API error in one line, with the key removed if it ever appears.
function describeError(error) {
  const key = process.env.ANTHROPIC_API_KEY;
  return `${error.name}: ${error.message}`.replaceAll(key, '[hidden key]');
}

// Sends one request and returns { reply } with the parsed JSON, or { error }.
// "schema" tells the API which JSON shape the reply must have.
async function askClaude({ model, instructions, data, schema }) {
  if (!process.env.ANTHROPIC_API_KEY) return { error: 'No API key is set.' };
  try {
    // The SDK reads ANTHROPIC_API_KEY itself and retries temporary errors.
    const client = new Anthropic({ timeout: 120000 });
    const response = await client.messages.create({
      model,
      max_tokens: 16000,
      system: instructions,
      output_config: {
        effort: 'low', // these are small tasks, so keep thinking (and cost) low
        format: { type: 'json_schema', schema },
      },
      messages: [{ role: 'user', content: JSON.stringify(data, null, 2) }],
    });

    if (!firstSuccessShown) {
      console.log(`Claude API: first call worked (${response.model})`);
      firstSuccessShown = true;
    }
    addUsage(model, response.usage);
    const { input_tokens: input, output_tokens: output } = response.usage;
    console.log(`Claude API: used ${input} input and ${output} output tokens`);

    const text = response.content.find((block) => block.type === 'text')?.text;
    try {
      return { reply: JSON.parse(text) };
    } catch {
      return { error: `Claude's reply was not valid JSON (${response.stop_reason}).` };
    }
  } catch (error) {
    const message = describeError(error);
    console.log(`Claude API: call failed. ${message}`);
    return { error: `The Claude API call failed. ${message}` };
  }
}

// Sends one turn of a conversation in which Claude may use tools.
// Returns { response } or { error }. The caller runs the tools and loops.
async function callClaude({ model, system, tools, messages }) {
  if (!process.env.ANTHROPIC_API_KEY) return { error: 'No API key is set.' };
  try {
    const client = new Anthropic({ timeout: 120000 });
    const response = await client.messages.create({
      model,
      max_tokens: 8000,
      system,
      tools,
      output_config: { effort: 'medium' }, // several steps, so a little more thinking than askClaude
      messages,
    });
    addUsage(model, response.usage);
    const { input_tokens: input, output_tokens: output } = response.usage;
    console.log(`Claude API: used ${input} input and ${output} output tokens`);
    return { response };
  } catch (error) {
    const message = describeError(error);
    console.log(`Claude API: call failed. ${message}`);
    return { error: `The Claude API call failed. ${message}` };
  }
}

module.exports = { askClaude, callClaude, getUsage };
