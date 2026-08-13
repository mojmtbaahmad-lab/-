const {
  Client,
  GatewayIntentBits,
  PermissionsBitField,
  REST,
  Routes,
  SlashCommandBuilder,
} = require("discord.js");

const TOKEN = process.env.DISCORD_TOKEN;
const CLIENT_ID = process.env.CLIENT_ID;

if (!TOKEN || !CLIENT_ID) {
  console.error("Missing DISCORD_TOKEN or CLIENT_ID in Railway Variables.");
  process.exit(1);
}

const commands = [
  new SlashCommandBuilder()
    .setName("مسح")
    .setDescription("يمسح رسائل من الروم")
    .addIntegerOption(o =>
      o.setName("العدد").setDescription("من 1 إلى 100").setRequired(true).setMinValue(1).setMaxValue(100)
    ),
  new SlashCommandBuilder()
    .setName("طرد")
    .setDescription("يطرد عضوًا من السيرفر")
    .addUserOption(o => o.setName("العضو").setDescription("العضو").setRequired(true))
    .addStringOption(o => o.setName("السبب").setDescription("السبب")),
  new SlashCommandBuilder()
    .setName("حظر")
    .setDescription("يحظر عضوًا من السيرفر")
    .addUserOption(o => o.setName("العضو").setDescription("العضو").setRequired(true))
    .addStringOption(o => o.setName("السبب").setDescription("السبب")),
  new SlashCommandBuilder()
    .setName("معلومات")
    .setDescription("يعرض معلومات عن البوت"),
].map(c => c.toJSON());

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
});

client.once("ready", async () => {
  console.log(`Online as ${client.user.tag}`);

  const rest = new REST({ version: "10" }).setToken(TOKEN);
  try {
    await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
    console.log("Arabic slash commands registered.");
  } catch (err) {
    console.error("Command registration failed:", err);
  }
});

client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;

  const name = interaction.commandName;

  if (name === "معلومات") {
    return interaction.reply({
      content: "🤖 **البوت يعمل بنجاح!**\nنسخة عربية تجريبية شبيهة بفكرة ProBot.",
      ephemeral: true,
    });
  }

  if (!interaction.memberPermissions?.has(PermissionsBitField.Flags.ManageMessages) &&
      ["مسح", "طرد", "حظر"].includes(name)) {
    return interaction.reply({ content: "❌ تحتاج صلاحية الإدارة لاستخدام هذا الأمر.", ephemeral: true });
  }

  if (name === "مسح") {
    const amount = interaction.options.getInteger("العدد");
    if (!interaction.channel?.isTextBased()) return;
    try {
      const deleted = await interaction.channel.bulkDelete(amount, true);
      return interaction.reply({ content: `🧹 تم مسح **${deleted.size}** رسالة.`, ephemeral: true });
    } catch {
      return interaction.reply({ content: "❌ ما قدرت أمسح الرسائل. تأكد من صلاحيات البوت.", ephemeral: true });
    }
  }

  const user = interaction.options.getUser("العضو");
  const reason = interaction.options.getString("السبب") || "بدون سبب";
  const member = await interaction.guild.members.fetch(user.id).catch(() => null);

  if (!member) return interaction.reply({ content: "❌ العضو غير موجود في السيرفر.", ephemeral: true });

  if (name === "طرد") {
    if (!member.kickable) return interaction.reply({ content: "❌ ما أقدر أطرد هذا العضو بسبب الرتب أو الصلاحيات.", ephemeral: true });
    await member.kick(reason);
    return interaction.reply(`👢 تم طرد **${user.tag}**\nالسبب: ${reason}`);
  }

  if (name === "حظر") {
    if (!member.bannable) return interaction.reply({ content: "❌ ما أقدر أحظر هذا العضو بسبب الرتب أو الصلاحيات.", ephemeral: true });
    await member.ban({ reason });
    return interaction.reply(`🔨 تم حظر **${user.tag}**\nالسبب: ${reason}`);
  }
});

client.login(TOKEN);
