import 'dart:async';
import 'dart:convert';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'wisdom.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(const BabuniVibez());
}

class BabuniVibez extends StatelessWidget {
  const BabuniVibez({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    debugShowCheckedModeBanner:false,
    title:'BabuniVibez',
    theme:ThemeData(useMaterial3:true,colorScheme:ColorScheme.fromSeed(
      seedColor:const Color(0xff6d785e))),
    darkTheme:ThemeData(useMaterial3:true,colorScheme:ColorScheme.fromSeed(
      seedColor:const Color(0xffa4af91),brightness:Brightness.dark)),
    home:const DailyScreen(),
  );
}

class DailyScreen extends StatefulWidget {
  const DailyScreen({super.key});
  @override
  State<DailyScreen> createState()=>_DailyScreenState();
}

class _DailyScreenState extends State<DailyScreen> with WidgetsBindingObserver {
  static const key='babunivibez.profile.v1';
  final prefs=SharedPreferencesAsync();
  WisdomLibrary? library;
  String? birth,seed;
  TimeOfDay reminder=const TimeOfDay(hour:7,minute:0);
  bool loading=true,busy=false;
  String? error;
  Timer? timer;

  @override
  void initState(){
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    load();
    timer=Timer.periodic(const Duration(minutes:1),(_){
      if(mounted && birth!=null) setState((){});
    });
  }
  @override
  void dispose(){
    timer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }
  @override
  void didChangeAppLifecycleState(AppLifecycleState state){
    if(state==AppLifecycleState.resumed && mounted) setState((){});
  }

  Future<void> load() async {
    if(mounted)setState((){loading=true;error=null;});
    try {
      final lib=WisdomLibrary(await rootBundle.loadString('assets/wisdom.json'));
      final raw=await prefs.getString(key);
      if(!mounted)return;
      setState((){
        library=lib;
        if(raw!=null){
          final p=jsonDecode(raw) as Map<String,dynamic>;
          final candidate=p['birth'] as String;
          final localSeed=p['seed'] as String;
          final hour=p['hour'] as int, minute=p['minute'] as int;
          if(!parseCivil(candidate).isAfter(DateTime.now()) &&
              RegExp(r'^[0-9a-f]{32}$').hasMatch(localSeed) &&
              hour>=0 && hour<24 && minute>=0 && minute<60){
            birth=candidate;seed=localSeed;
            reminder=TimeOfDay(hour:hour,minute:minute);
          }
        }
        loading=false;
      });
    }catch(_){
      if(mounted)setState((){loading=false;error='Could not load local data.';});
    }
  }

  String newSeed(){
    final random=Random.secure();
    return List.generate(16,(_)=>random.nextInt(256).toRadixString(16).padLeft(2,'0')).join();
  }

  Future<void> save(String date,String value,TimeOfDay time) async {
    setState((){busy=true;error=null;});
    try{
      await prefs.setString(key,jsonEncode({
        'birth':date,'seed':value,'hour':time.hour,'minute':time.minute
      }));
      if(mounted)setState((){birth=date;seed=value;reminder=time;});
    }catch(_){
      if(mounted)setState(()=>error='Could not save your local settings.');
    }finally{
      if(mounted)setState(()=>busy=false);
    }
  }

  Future<void> setup() async {
    final now=DateTime.now();
    final max=now.year>2100?DateTime(2100,12,31):DateTime(now.year,now.month,now.day);
    final picked=await showDatePicker(context:context,
      initialDate:birth==null?DateTime(1990,1,1):parseCivil(birth!),
      firstDate:DateTime(1901),lastDate:max,
      helpText:'Your birthday',initialEntryMode:DatePickerEntryMode.input);
    if(picked!=null && mounted)await save(civilDate(picked),seed??newSeed(),reminder);
  }

  Future<void> changeTime() async{
    final time=await showTimePicker(context:context,initialTime:reminder);
    if(time!=null && mounted && birth!=null)await save(birth!,seed!,time);
  }

  Future<void> reset() async{
    final confirmed=await showDialog<bool>(context:context,builder:(ctx)=>AlertDialog(
      title:const Text('Erase local profile?'),
      content:const Text('Your birthday and local settings will be removed.'),
      actions:[
        TextButton(onPressed:()=>Navigator.pop(ctx,false),child:const Text('Cancel')),
        TextButton(onPressed:()=>Navigator.pop(ctx,true),child:const Text('Erase')),
      ]));
    if(confirmed!=true || !mounted)return;
    setState(()=>busy=true);
    try{
      await prefs.remove(key);
      if(mounted)setState((){birth=null;seed=null;reminder=const TimeOfDay(hour:7,minute:0);error=null;});
    }catch(_){
      if(mounted)setState(()=>error='Could not erase local settings.');
    }finally{
      if(mounted)setState(()=>busy=false);
    }
  }

  Future<void> settings() async{
    await showModalBottomSheet<void>(context:context,builder:(ctx)=>SafeArea(
      child:Column(mainAxisSize:MainAxisSize.min,children:[
        ListTile(leading:const Icon(Icons.cake_outlined),title:const Text('Birthday'),
          subtitle:Text(birth!),onTap:(){Navigator.pop(ctx);setup();}),
        ListTile(leading:const Icon(Icons.schedule),title:const Text('Preferred reminder time'),
          subtitle:Text('${reminder.format(context)} · scheduling not yet implemented'),
          onTap:(){Navigator.pop(ctx);changeTime();}),
        ListTile(leading:const Icon(Icons.delete_outline),title:const Text('Erase local profile'),
          onTap:(){Navigator.pop(ctx);reset();}),
      ])));
  }

  void showSource(DailyWisdom message){
    final s=message.source!;
    showDialog<void>(context:context,builder:(ctx)=>AlertDialog(
      title:Text(s['title'] as String),
      content:SingleChildScrollView(child:Text([
        s['author'],s['edition'],message.locator??'',s['rights'],s['url']
      ].where((v)=>v.toString().isNotEmpty).join('\n\n'))),
      actions:[TextButton(onPressed:()=>Navigator.pop(ctx),child:const Text('Close'))]));
  }

  List<Widget> messageWidgets(DailyWisdom message,ThemeData t){
    return [
      Text(MaterialLocalizations.of(context).formatFullDate(DateTime.now()),
        textAlign:TextAlign.center,style:t.textTheme.labelLarge),
      const SizedBox(height:24),
      Text(message.quote==null?message.text:'“${message.quote}”',
        textAlign:TextAlign.center,style:t.textTheme.headlineSmall?.copyWith(height:1.55)),
      if(message.quote!=null)...[
        const SizedBox(height:12),
        Text('${message.source!['author']} · ${message.source!['title']}',
          textAlign:TextAlign.center,style:t.textTheme.bodySmall),
        const SizedBox(height:24),
        Text(message.reflection!,textAlign:TextAlign.center,style:t.textTheme.bodyLarge?.copyWith(height:1.5)),
      ]else if(message.source!=null)...[
        const SizedBox(height:12),
        Text('Inspired by ${message.source!['author']}',textAlign:TextAlign.center,style:t.textTheme.bodySmall),
      ],
      if(message.source!=null)TextButton(onPressed:()=>showSource(message),child:const Text('Source')),
      const SizedBox(height:24),
      Center(child:IconButton(tooltip:'Copy message',icon:const Icon(Icons.copy_outlined),
        onPressed:()async{
          await Clipboard.setData(ClipboardData(text:message.text));
          if(mounted)ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('Copied')));
        })),
    ];
  }

  @override
  Widget build(BuildContext context){
    final t=Theme.of(context);
    DailyWisdom? message;
    if(library!=null && birth!=null && seed!=null){
      try{message=library!.daily(birth!,civilDate(DateTime.now()),seed!);}
      catch(_){/* Display a local error rather than logging profile data. */}
    }
    return Scaffold(
      appBar:AppBar(title:const Text('BabuniVibez'),centerTitle:true,
        actions:[if(birth!=null)IconButton(icon:const Icon(Icons.settings_outlined),
          tooltip:'Settings',onPressed:busy?null:settings)]),
      body:SafeArea(child:loading?const Center(child:CircularProgressIndicator()):
        Center(child:SingleChildScrollView(padding:const EdgeInsets.all(28),
          child:ConstrainedBox(constraints:const BoxConstraints(maxWidth:480),
            child:Column(mainAxisSize:MainAxisSize.min,crossAxisAlignment:CrossAxisAlignment.stretch,children:[
              Icon(Icons.wb_sunny_outlined,size:58,color:t.colorScheme.primary),
              const SizedBox(height:32),
              if(error!=null)Padding(padding:const EdgeInsets.only(bottom:16),child:Text(error!,textAlign:TextAlign.center)),
              if(library==null)...[
                const Text('The local wisdom library could not be opened.',textAlign:TextAlign.center),
                TextButton(onPressed:load,child:const Text('Try again')),
              ]else if(birth==null)...[
                Text('A little wisdom for every day.',style:t.textTheme.headlineMedium,textAlign:TextAlign.center),
                const SizedBox(height:16),
                const Text('Enter your birthday to begin. Your profile stays in local app storage. No account or internet service is used.',textAlign:TextAlign.center),
                const SizedBox(height:28),
                FilledButton(onPressed:busy?null:setup,child:const Text('Choose birthday')),
              ]else if(message==null)...[
                const Text('No message could be generated for this date.',textAlign:TextAlign.center),
              ]else ...messageWidgets(message,t),
            ]))))),
    );
  }
}
