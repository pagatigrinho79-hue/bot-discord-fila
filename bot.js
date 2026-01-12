const {
  Client,
  GatewayIntentBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
  PermissionsBitField
} = require("discord.js");

const client = new Client({
  intents: [GatewayIntentBits.Guilds]
});


const TOKEN = process.env.TOKEN;

// 🗺️ MAPAS
const mapas = ["Ferro Velho", "Fazenda", "Vermelho", "Niobio"];

// 🎮 ESTADO
let fila = [];
let tamanhoTime = 0;
let mensagemFila = null;
let filaAberta = false;

client.once("ready", async () => {
  console.log(`✅ Bot ligado como ${client.user.tag}`);

  const guild = client.guilds.cache.first();
  if (!guild) return;

  await guild.commands.set([
    { name: "fila2v2", description: "Abrir fila 2v2" },
    { name: "fila3v3", description: "Abrir fila 3v3" },
    { name: "fila4v4", description: "Abrir fila 4v4" }
  ]);
});

// 🎲 Embaralhar
function shuffle(arr) {
  return arr.sort(() => Math.random() - 0.5);
}

// 🖼️ Embed da fila
function embedFila() {
  return new EmbedBuilder()
    .setTitle(`Fila ${tamanhoTime}v${tamanhoTime}`)
    .setColor(0x2b2d31)
    .setDescription(
      fila.length
        ? fila.map((u, i) => `**${i + 1}.** ${u}`).join("\n")
        : "_Aguardando jogadores_"
    )
    .setFooter({
      text: `${fila.length}/${tamanhoTime * 2} jogadores`
    });
}

// 🔘 Botões
function botoes() {
  return [
    new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("entrar")
        .setLabel("Entrar")
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId("sair")
        .setLabel("Sair")
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId("fechar")
        .setLabel("Fechar (ADM)")
        .setStyle(ButtonStyle.Danger)
    )
  ];
}

client.on("interactionCreate", async (interaction) => {
  // SLASH
  if (interaction.isChatInputCommand()) {
    if (interaction.commandName.startsWith("fila")) {
      fila = [];
      filaAberta = true;

      if (interaction.commandName === "fila2v2") tamanhoTime = 2;
      if (interaction.commandName === "fila3v3") tamanhoTime = 3;
      if (interaction.commandName === "fila4v4") tamanhoTime = 4;

      mensagemFila = await interaction.reply({
        embeds: [embedFila()],
        components: botoes(),
        fetchReply: true
      });
    }
  }

  // BOTÕES
  if (interaction.isButton()) {
    if (!filaAberta) return interaction.deferUpdate();

    const mention = `<@${interaction.user.id}>`;

    // 🔒 FECHAR (ADM)
    if (interaction.customId === "fechar") {
      if (
        !interaction.member.permissions.has(
          PermissionsBitField.Flags.Administrator
        )
      ) {
        return interaction.reply({
          content: "❌ Apenas administradores podem fechar a fila.",
          ephemeral: true
        });
      }

      filaAberta = false;
      fila = [];
      await mensagemFila.delete().catch(() => {});
      return interaction.deferUpdate();
    }

    // ✅ ENTRAR
    if (interaction.customId === "entrar") {
      if (!fila.includes(mention)) fila.push(mention);

      await mensagemFila.edit({ embeds: [embedFila()] });

      if (fila.length === tamanhoTime * 2) {
        filaAberta = false;

        const jogadores = shuffle([...fila]);
        const ladoA = jogadores.slice(0, tamanhoTime);
        const ladoB = jogadores.slice(tamanhoTime);

        const mapasSorteados = shuffle([...mapas]).slice(0, 3);

        await mensagemFila.delete().catch(() => {});
        fila = [];

        const embedFinal = new EmbedBuilder()
          .setTitle(`Partida ${tamanhoTime}v${tamanhoTime}`)
          .setColor(0x57f287)
          .addFields(
            { name: "🅰️ Lado A", value: ladoA.join("\n"), inline: true },
            { name: "🅱️ Lado B", value: ladoB.join("\n"), inline: true },
            {
              name: "🗺️ Mapas",
              value:
                `**1️⃣ ${mapasSorteados[0]}**\n` +
                `**2️⃣ ${mapasSorteados[1]}**\n` +
                `**3️⃣ ${mapasSorteados[2]}**`
            }
          );

        await interaction.channel.send({ embeds: [embedFinal] });
      }

      return interaction.deferUpdate();
    }

    // ❌ SAIR
    if (interaction.customId === "sair") {
      fila = fila.filter(u => u !== mention);
      await mensagemFila.edit({ embeds: [embedFila()] });
      return interaction.deferUpdate();
    }
  }
});

client.login(TOKEN);
