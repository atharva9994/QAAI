// The only file that talks to the Claude API.
const Anthropic = require('@anthropic-ai/sdk');

let firstSuccessShown = false;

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

module.exports = { askClaude };
