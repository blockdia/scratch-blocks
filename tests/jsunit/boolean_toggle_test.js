'use strict';

/* global assertEquals, assertNotNull, assertNull */
/* exported test_booleanToggleField, test_booleanInputGetsDefaultShadowDom,
  test_booleanShadowMatchesEmptyInputWidth,
  test_insertionMarkerDoesNotMaterializeBooleanShadow */

function booleanToggleTest_defineBooleanBlock() {
  Blockly.Blocks['operator_boolean'] = {
    init: function() {
      this.appendDummyInput()
          .appendField(new Blockly.FieldBooleanToggle('FALSE'), 'VALUE');
      this.setOutput(true, 'Boolean');
      this.setOutputShape(Blockly.OUTPUT_SHAPE_HEXAGONAL);
    }
  };
}

function test_booleanToggleField() {
  var field = new Blockly.FieldBooleanToggle('FALSE');
  assertEquals(32, field.getSize().width);
  assertEquals(24, field.getSize().height);
  assertEquals('FALSE', field.getValue());
  field.showEditor_();
  assertEquals('TRUE', field.getValue());
  field.showEditor_();
  assertEquals('FALSE', field.getValue());
}

function test_booleanInputGetsDefaultShadowDom() {
  var workspace = new Blockly.Workspace();
  var block = new Blockly.Block(workspace);
  var input = block.appendValueInput('CONDITION').setCheck('Boolean');
  var shadow = input.connection.getShadowDom();
  assertNotNull(shadow);
  assertEquals('operator_boolean', shadow.getAttribute('type'));
  assertEquals('FALSE', shadow.firstChild.textContent);
  workspace.dispose();
}

/* exported test_booleanMutationLoadsExplicitShadowBeforeCreatingDefaults */
function test_booleanMutationLoadsExplicitShadowBeforeCreatingDefaults() {
  booleanToggleTest_defineBooleanBlock();
  // Procedure calls create their inputs in domToMutation, before the loader
  // processes the corresponding value elements.
  Blockly.Blocks['boolean_mutation_test'] = {
    init: function() {},
    domToMutation: function() {
      this.appendValueInput('covered').setCheck('Boolean');
      this.appendValueInput('empty').setCheck('Boolean');
    }
  };
  var workspace = Blockly.inject('blocklyDiv', {});
  try {
    var xml = '<xml><block type="boolean_mutation_test" id="parent">' +
        '<mutation/><value name="covered">' +
        '<block type="operator_boolean" id="reporter"/>' +
        '<shadow type="operator_boolean" id="saved">' +
        '<field name="VALUE">TRUE</field></shadow>' +
        '</value></block></xml>';
    Blockly.Xml.domToWorkspace(Blockly.Xml.textToDom(xml), workspace);
    var parent = workspace.getBlockById('parent');
    var input = parent.getInput('covered').connection;
    assertEquals('saved', input.getShadowDom().getAttribute('id'));
    assertEquals('reporter', input.targetBlock().id);
    assertEquals('FALSE', parent.getInputTargetBlock('empty').getFieldValue('VALUE'));
    input.targetBlock().outputConnection.disconnect();
    assertEquals('saved', input.targetBlock().id);
    assertEquals('TRUE', input.targetBlock().getFieldValue('VALUE'));
  } finally {
    workspace.dispose();
    delete Blockly.Blocks['operator_boolean'];
    delete Blockly.Blocks['boolean_mutation_test'];
  }
}

function test_booleanShadowMatchesEmptyInputWidth() {
  booleanToggleTest_defineBooleanBlock();
  Blockly.Blocks['boolean_parent_for_size_test'] = {
    init: function() {
      this.appendValueInput('CONDITION').setCheck('Boolean');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
    }
  };
  var workspace = Blockly.inject('blocklyDiv', {});
  var block = workspace.newBlock('boolean_parent_for_size_test');
  block.initSvg();
  block.render(false);
  var shadow = block.getInputTargetBlock('CONDITION');
  assertNotNull(shadow);
  assertEquals(Blockly.BlockSvg.INPUT_SHAPE_HEXAGONAL_WIDTH,
      shadow.getHeightWidth().width);
  workspace.dispose();
  delete Blockly.Blocks['operator_boolean'];
  delete Blockly.Blocks['boolean_parent_for_size_test'];
}

function test_insertionMarkerDoesNotMaterializeBooleanShadow() {
  booleanToggleTest_defineBooleanBlock();
  Blockly.Blocks['boolean_parent_for_marker_test'] = {
    init: function() {
      this.appendValueInput('CONDITION').setCheck('Boolean');
      this.setPreviousStatement(true);
      this.setNextStatement(true);
    }
  };
  var workspace = Blockly.inject('blocklyDiv', {});
  var block = workspace.newBlock('boolean_parent_for_marker_test');
  block.initSvg();
  block.render(false);
  var manager = new Blockly.InsertionMarkerManager(block);
  var insertionMarker = workspace.getAllBlocks().filter(function(candidate) {
    return candidate.isInsertionMarker();
  })[0];
  assertNotNull(insertionMarker);
  assertNull(insertionMarker.getInputTargetBlock('CONDITION'));
  manager.dispose();
  workspace.dispose();
  delete Blockly.Blocks['operator_boolean'];
  delete Blockly.Blocks['boolean_parent_for_marker_test'];
}

/* exported test_booleanShadowRespawnsOnlyOnce */
function test_booleanShadowRespawnsOnlyOnce() {
  booleanToggleTest_defineBooleanBlock();
  Blockly.Blocks['boolean_parent_for_respawn_test'] = {
    init: function() {
      this.appendValueInput('CONDITION').setCheck('Boolean');
    }
  };
  var workspace = Blockly.inject('blocklyDiv', {});
  try {
    var parent = workspace.newBlock('boolean_parent_for_respawn_test');
    parent.initSvg();
    parent.render(false);
    var reporter = workspace.newBlock('operator_boolean');
    reporter.initSvg();
    reporter.render(false);
    var connection = parent.getInput('CONDITION').connection;
    for (var i = 0; i < 3; i++) {
      connection.connect(reporter.outputConnection);
      reporter.outputConnection.disconnect();
      var shadow = connection.targetBlock();
      assertNotNull(shadow);
      var id = shadow.id;
      connection.respawnShadow_();
      assertEquals(id, connection.targetBlock().id);
      assertEquals(3, workspace.getAllBlocks(false).length);
      connection.connect(reporter.outputConnection);
      connection.respawnShadow_();
      assertEquals(reporter.id, connection.targetBlock().id);
    }
  } finally {
    workspace.dispose();
    delete Blockly.Blocks['operator_boolean'];
    delete Blockly.Blocks['boolean_parent_for_respawn_test'];
  }
}
