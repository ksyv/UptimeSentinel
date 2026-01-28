require('dotenv').config();

const {Client, GatewayIntentBits, EmbedBuilder, REST, Routes, SlashCommandBuilder, Event, Events } = require('discord.js');
const axios = require('axios');

const client = new Client({ intents: [GatewayIntentBits.Guilds]});

const commands = [
    new SlashCommandBuilder()
        .setName('check')
        .setDescription(`Vérifie si un site est bien en ligne`)
        .addStringOption(option =>
            option.setName(`url`)
                .setDescription(`L'URL complète du site à checker`)
                .setRequired(true)
        )
].map(command => command.toJSON());

const rest = new REST({ version: '10'}).setToken(process.env.TOKEN)

client.once(Events.ClientReady, async (c) =>{
    try {
        await rest.put(Routes.applicationCommands(c.user.id), {body: commands});
        console.log(`Sentinel est prêt sur ${c.user.tag}`);

        setInterval(async () => {
            try {
                await axios.get('https://www.my-booklist.com/', { timeout: 5000});
                console.log(`Check Auto myBookList: OK`);
            } catch (err) {
                console.log(`Attention: MyBookList est injoignable`);
            }
        }, 10000)
    } catch (error) {
        console.log(`Erreur d'initialisation`);
    }
});

client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    if (interaction.commandName === 'check') {
        const url = interaction.options.getString('url');

        await interaction.deferReply();
        const start = Date.now();

        try {
            const targetUrl = url.startsWith('http') ? url : `https://${url}`;
            const response = await axios.get(targetUrl, {timeout: 5000});
            const duration = Date.now() - start;

            const embed = new EmbedBuilder()
                .setColor(0x00FF00)
                .setTitle('🟢 Site Operationel')
                .addFields(
                    {name: 'URL', value: targetUrl},
                    {name: 'Statut', value: `${response.status} OK`, inline: true},
                    {name: 'Latence', value: `${duration}ms`, inline: true}
                );
            await interaction.editReply({embeds: [embed]});
        } catch (error) {
            const embed = new EmbedBuilder()
                .setColor(0xFF0000)
                .setTitle('🔴 Site indisponible')
                .addFields({name: 'Erreur', value: error.message});
            await interaction.editReply({embeds: [embed]});
        }
    }
});

client.login(process.env.TOKEN);