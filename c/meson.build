project(
  'carburanti_backend',
  'c',
  meson_version : '>= 1.3.0',
  version : '0.1',
  default_options : [
    'warning_level=3',
    'c_std=c17',
    'b_pie=true',
    'c_args=-fstack-protector-all,-fstack-clash-protection,-D_FORTIFY_SOURCE=2'
  ],
)

buildtype = get_option('buildtype')

if buildtype == 'debug' or buildtype == 'debugoptimized'
  override_options(['optimization=g', 'b_sanitize=address,undefined'])
endif

if buildtype == 'debugoptimized' or buildtype == 'release'
  override_options(['optimization=3'])
endif

dependencies = [
  dependency('kcgi'),
]

exe = executable(
  'carburanti_backend',
  'src/carburanti_backend.c',
  dependencies : dependencies,
  install : true,
)

test('basic', exe)
