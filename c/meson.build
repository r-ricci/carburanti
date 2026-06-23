project(
  'carburanti_backend',
  'c',
  meson_version : '>= 1.3.0',
  version : '0.1',
  default_options : [
    'warning_level=3',
    'c_std=c17',
    'optimization=g',
    'b_sanitize=address,undefined',
    'b_pie=true',
  ],
)

# TODO: build options depending on build type (then update notes)
# https://mesonbuild.com/Builtin-options.html#details-for-buildtype
# https://github.com/mesonbuild/meson/discussions/14217
# list of options in notes, + maybe more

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
